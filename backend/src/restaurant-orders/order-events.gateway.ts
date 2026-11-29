import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { Subscription } from 'rxjs';
import { PrismaService } from '@src/prisma/prisma.service';
import { JWT_CONSTANTS } from '@src/auth/constants/jwt.constants';
import { OrderEventsService } from './order-events.service';
import { restaurantRoom, userRoom } from './order-events';

// Sockets must present a valid access token; rooms are derived server-side from it.
@WebSocketGateway({ namespace: '/orders', cors: { origin: true, credentials: true } })
export class OrderEventsGateway implements OnGatewayConnection, OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderEventsGateway.name);
  private subscription?: Subscription;

  @WebSocketServer() server!: Server;

  constructor(
    private readonly events: OrderEventsService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit() {
    this.subscription = this.events.events$.subscribe(event => {
      this.server
        ?.to(restaurantRoom(event.restaurantId))
        .to(userRoom(event.userId))
        .emit(event.type, event);
    });
  }

  onModuleDestroy() {
    this.subscription?.unsubscribe();
  }

  // Users join their own room; owners also join the rooms of restaurants they own.
  async handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ??
        client.handshake.headers.authorization?.replace(/^Bearer /, '');
      if (!token) throw new Error('missing token');
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET') || JWT_CONSTANTS.ACCESS_TOKEN.SECRET,
      });
      await client.join(userRoom(payload.sub));
      const restaurants = await this.prisma.restaurant.findMany({
        where: { ownerId: payload.sub },
        select: { id: true },
      });
      await client.join(restaurants.map(r => restaurantRoom(r.id)));
      client.emit('orders.ready');
    } catch (err) {
      this.logger.warn(`Rejected socket ${client.id}: ${(err as Error).message}`);
      client.disconnect(true);
    }
  }
}
