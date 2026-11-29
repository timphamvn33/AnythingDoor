import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus } from '@db/generated/prisma/client';
import { Prisma } from '@db/generated/prisma';
import { PrismaService } from '@src/prisma/prisma.service';
import { serializeDecimals } from '@src/prisma/decimal-response.interceptor';
import { OrderEventsService } from './order-events.service';
import {
  ACTIVE_STATUSES,
  DELETABLE_STATUSES,
  canTransition,
  type OrderEventType,
} from './order-events';
import type { CreateRestaurantOrderDto, OrderLineDto } from './dto/order-items.dto';

export type OrderActor = 'owner' | 'buyer';

// Which actor may move an order into each status. `done` is "received by the
// buyer"; driver-driven updates will plug in through the driver server later.
const ACTOR_STATUSES: Record<OrderActor, OrderStatus[]> = {
  owner: [OrderStatus.accepted, OrderStatus.rejected, OrderStatus.preparing, OrderStatus.ready],
  buyer: [OrderStatus.cancelled, OrderStatus.done],
};

const orderInclude = {
  orderItems: true,
  user: { select: { id: true, name: true, phone: true } },
  address: true,
} satisfies Prisma.OrderInclude;

@Injectable()
export class RestaurantOrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: OrderEventsService,
  ) {}

  async addOrder(restaurantId: string, userId: string, dto: CreateRestaurantOrderDto) {
    await this.requireRestaurant(restaurantId);
    const lines = await this.priceLines(restaurantId, dto.items);
    const order = await this.prisma.order.create({
      data: {
        userId,
        restaurantId,
        status: OrderStatus.pending,
        total: lines.total,
        submittedAt: new Date(),
        ...(dto.addressId && { addressId: dto.addressId }),
        ...(dto.paymentId && { paymentId: dto.paymentId }),
        orderItems: { create: lines.rows },
        statusHistory: { create: { status: OrderStatus.pending, actorId: userId } },
      },
      include: orderInclude,
    });
    this.emit('order.created', order, userId);
    return order;
  }

  async checkout(orderId: string, userId: string) {
    const cart = await this.prisma.order.findFirst({
      where: { id: orderId, userId, restaurantId: null, status: OrderStatus.pending },
      include: { orderItems: { include: { menuItem: true } } },
    });
    if (!cart) throw new NotFoundException('Cart not found');
    if (cart.orderItems.length === 0) throw new BadRequestException('Cart is empty');
    if (cart.orderItems.some(i => !i.menuItem || !i.menuItem.available || i.menuItem.archivedAt)) {
      throw new BadRequestException('Remove unavailable items before checkout');
    }
    const restaurantIds = new Set(cart.orderItems.map(i => i.menuItem!.restaurantId));
    const [restaurantId] = [...restaurantIds];
    if (restaurantIds.size !== 1 || !restaurantId) {
      throw new BadRequestException('An order can only contain items from one restaurant');
    }
    const total = cart.orderItems.reduce(
      (sum, i) => sum.plus(i.price.mul(i.quantity)),
      new Prisma.Decimal(0),
    );

    const [, order] = await this.prisma.$transaction([
      ...cart.orderItems.map(i =>
        this.prisma.orderItem.update({
          where: { id: i.id },
          data: { itemName: i.itemName ?? i.menuItem!.name },
        }),
      ),
      this.prisma.order.update({
        where: { id: orderId },
        data: {
          restaurantId,
          total,
          submittedAt: new Date(),
          statusHistory: { create: { status: OrderStatus.pending, actorId: userId } },
        },
        include: orderInclude,
      }),
    ] as const);
    this.emit('order.created', order, userId);
    return order;
  }

  async getOrders(restaurantId: string, ownerId: string, status?: OrderStatus) {
    await this.requireOwner(restaurantId, ownerId);
    return this.prisma.order.findMany({
      where: { restaurantId, status: status ?? { in: ACTIVE_STATUSES } },
      include: orderInclude,
      orderBy: { createdAt: 'asc' },
    });
  }

  async getOrder(restaurantId: string, orderId: string, userId: string) {
    const order = await this.requireOrder(restaurantId, orderId);
    await this.requireParticipant(order, userId);
    return order;
  }

  async editOrder(
    restaurantId: string,
    orderId: string,
    userId: string,
    dto: { items?: OrderLineDto[]; addressId?: string },
  ) {
    const order = await this.requireOrder(restaurantId, orderId);
    if (order.userId !== userId) throw new ForbiddenException('Only the buyer can edit an order');
    if (order.status !== OrderStatus.pending) {
      throw new ConflictException('Only pending orders can be edited');
    }
    const lines = dto.items ? await this.priceLines(restaurantId, dto.items) : undefined;
    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        ...(dto.addressId && { addressId: dto.addressId }),
        ...(lines && {
          total: lines.total,
          orderItems: { deleteMany: {}, create: lines.rows },
        }),
      },
      include: orderInclude,
    });
    this.emit('order.updated', updated, userId);
    return updated;
  }

  async changeStatus(
    restaurantId: string,
    orderId: string,
    userId: string,
    actor: OrderActor,
    status: OrderStatus,
  ) {
    const order = await this.requireOrder(restaurantId, orderId);
    if (actor === 'owner') await this.requireOwner(restaurantId, userId);
    else if (order.userId !== userId) throw new ForbiddenException('Not your order');

    if (!ACTOR_STATUSES[actor].includes(status) || !canTransition(order.status, status)) {
      throw new ConflictException(`Cannot move order from ${order.status} to ${status}`);
    }

    // Conditional update guards against two actors racing on the same order.
    const { count } = await this.prisma.order.updateMany({
      where: { id: orderId, status: order.status },
      data: { status },
    });
    if (count === 0) throw new ConflictException('Order status changed, please retry');
    await this.prisma.orderStatusHistory.create({ data: { orderId, status, actorId: userId } });

    const updated = await this.requireOrder(restaurantId, orderId);
    this.emit('order.status_changed', updated, userId);
    return updated;
  }

  async deleteOrder(restaurantId: string, orderId: string, userId: string) {
    const order = await this.requireOrder(restaurantId, orderId);
    await this.requireParticipant(order, userId);
    if (!DELETABLE_STATUSES.includes(order.status)) {
      throw new ConflictException(`A ${order.status} order cannot be deleted`);
    }
    await this.prisma.order.delete({ where: { id: orderId } });
    this.emit('order.deleted', order, userId);
  }

  private emit(type: OrderEventType, order: any, actorId: string) {
    this.events.publish({
      type,
      orderId: order.id,
      restaurantId: order.restaurantId,
      userId: order.userId,
      status: order.status,
      actorId,
      order: serializeDecimals(order),
    });
  }

  private async requireRestaurant(restaurantId: string) {
    const restaurant = await this.prisma.restaurant.findUnique({ where: { id: restaurantId } });
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return restaurant;
  }

  private async requireOwner(restaurantId: string, userId: string) {
    const restaurant = await this.requireRestaurant(restaurantId);
    if (restaurant.ownerId !== userId) throw new ForbiddenException('Not the restaurant owner');
    return restaurant;
  }

  private async requireOrder(restaurantId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurantId },
      include: orderInclude,
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  private async requireParticipant(
    order: { userId: string; restaurantId: string | null },
    userId: string,
  ) {
    if (order.userId === userId) return;
    await this.requireOwner(order.restaurantId as string, userId);
  }

  // Prices come from the menu, never from the client.
  private async priceLines(restaurantId: string, items: OrderLineDto[]) {
    const ids = [...new Set(items.map(i => i.menuItemId))];
    const menuItems = await this.prisma.menuItem.findMany({
      where: { id: { in: ids }, restaurantId, available: true, archivedAt: null },
    });
    if (menuItems.length !== ids.length) {
      throw new BadRequestException('Some items are not available at this restaurant');
    }
    const byId = new Map(menuItems.map(m => [m.id, m]));
    let total = new Prisma.Decimal(0);
    const rows = items.map(({ menuItemId, quantity }) => {
      const menuItem = byId.get(menuItemId)!;
      total = total.plus(menuItem.price.mul(quantity));
      return { menuItemId, quantity, price: menuItem.price, itemName: menuItem.name };
    });
    return { rows, total };
  }
}
