import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { OrderStatus } from '@db/generated/prisma/client';
import { JwtAuthGuard } from '@src/auth/use-cases/guards/jwt-auth.guard';
import { User } from '@src/user/decorators/user.decorator';
import { RestaurantOrdersService } from './restaurant-orders.service';
import { CreateRestaurantOrderDto, UpdateRestaurantOrderDto } from './dto/order-items.dto';

@UseGuards(JwtAuthGuard)
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
@Controller('restaurant/:restaurantId/orders')
export class RestaurantOrdersController {
  constructor(private readonly service: RestaurantOrdersService) {}

  @Post()
  add(
    @Param('restaurantId') restaurantId: string,
    @User('userId') userId: string,
    @Body() body: CreateRestaurantOrderDto,
  ) {
    return this.service.addOrder(restaurantId, userId, body);
  }

  @Get()
  list(
    @Param('restaurantId') restaurantId: string,
    @User('userId') userId: string,
    @Query('status') status?: OrderStatus,
  ) {
    return this.service.getOrders(restaurantId, userId, status);
  }

  @Get(':orderId')
  get(
    @Param('restaurantId') restaurantId: string,
    @Param('orderId') orderId: string,
    @User('userId') userId: string,
  ) {
    return this.service.getOrder(restaurantId, orderId, userId);
  }

  @Patch(':orderId')
  edit(
    @Param('restaurantId') restaurantId: string,
    @Param('orderId') orderId: string,
    @User('userId') userId: string,
    @Body() body: UpdateRestaurantOrderDto,
  ) {
    return this.service.editOrder(restaurantId, orderId, userId, body);
  }

  @Delete(':orderId')
  @HttpCode(204)
  remove(
    @Param('restaurantId') restaurantId: string,
    @Param('orderId') orderId: string,
    @User('userId') userId: string,
  ) {
    return this.service.deleteOrder(restaurantId, orderId, userId);
  }

  @Post(':orderId/accepted')
  accepted(
    @Param('restaurantId') r: string,
    @Param('orderId') o: string,
    @User('userId') u: string,
  ) {
    return this.service.changeStatus(r, o, u, 'owner', OrderStatus.accepted);
  }

  @Post(':orderId/rejected')
  rejected(
    @Param('restaurantId') r: string,
    @Param('orderId') o: string,
    @User('userId') u: string,
  ) {
    return this.service.changeStatus(r, o, u, 'owner', OrderStatus.rejected);
  }

  @Post(':orderId/preparing')
  preparing(
    @Param('restaurantId') r: string,
    @Param('orderId') o: string,
    @User('userId') u: string,
  ) {
    return this.service.changeStatus(r, o, u, 'owner', OrderStatus.preparing);
  }

  @Post(':orderId/ready')
  ready(@Param('restaurantId') r: string, @Param('orderId') o: string, @User('userId') u: string) {
    return this.service.changeStatus(r, o, u, 'owner', OrderStatus.ready);
  }

  @Post(':orderId/cancelled')
  cancelled(
    @Param('restaurantId') r: string,
    @Param('orderId') o: string,
    @User('userId') u: string,
  ) {
    return this.service.changeStatus(r, o, u, 'buyer', OrderStatus.cancelled);
  }

  // Buyer confirms receipt; the order leaves the active lists on both sides.
  @Post(':orderId/received')
  received(
    @Param('restaurantId') r: string,
    @Param('orderId') o: string,
    @User('userId') u: string,
  ) {
    return this.service.changeStatus(r, o, u, 'buyer', OrderStatus.done);
  }
}
