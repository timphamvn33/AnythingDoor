import { Module } from '@nestjs/common';
import { AuthModule } from '@src/auth/auth.module';
import { PrismaService } from '@src/prisma/prisma.service';
import { RestaurantOrdersController } from './restaurant-orders.controller';
import { RestaurantOrdersService } from './restaurant-orders.service';
import { OrderEventsService } from './order-events.service';
import { OrderEventsGateway } from './order-events.gateway';
import { OrderQueueService } from './order-queue.service';
import { OrderCheckoutController } from './order-checkout.controller';

@Module({
  imports: [AuthModule],
  controllers: [RestaurantOrdersController, OrderCheckoutController],
  providers: [
    PrismaService,
    RestaurantOrdersService,
    OrderEventsService,
    OrderEventsGateway,
    OrderQueueService,
  ],
  exports: [OrderEventsService],
})
export class RestaurantOrdersModule {}
