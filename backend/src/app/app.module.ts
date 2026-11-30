import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AppController } from './app.controller';
import { UserModule } from '@src/user/user.module';
import { AuthModule } from '@src/auth/auth.module';
import { RestaurantModule } from '@src/restaurant/restaurant.module';
import { PaymentModule } from '@src/payment/payment.module';
import { OrderModule } from '@src/orders/order.module';
import { OrderItemModule } from '@src/order-items/order-item.module';
import { MenuItemModule } from '@src/menu-items/menu-item.module';
import { DeliveryModule } from '@src/delivery/delivery.module';
import { PrismaModule } from '@src/prisma/prisma.module';
import { RestaurantController } from '@src/restaurant/restaurant.controller';
import { PaymentController } from '@src/payment/payment.controller';
import { OrderItemController } from '@src/order-items/order-item.controller';
import { OrderController } from '@src/orders/order.controller';
import { MenuItemController } from '@src/menu-items/menu-item.controller';
import { DeliveryController } from '@src/delivery/delivery.controller';
import { RestaurantService } from '@src/restaurant/restaurant.service';
import { PaymentService } from '@src/payment/payment.service';
import { OrderService } from '@src/orders/order.service';
import { MenuItemService } from '@src/menu-items/menu-item.service';
import { OrderItemService } from '@src/order-items/order-item.service';
import { DeliveryService } from '@src/delivery/delivery.service';
import { PrismaService } from '@src/prisma/prisma.service';
import { ChatModule } from '@src/chat/chat.module';
import { DiscoveryModule } from '@src/discovery/discovery.module';
import { SousLabModule } from '@src/souslab/souslab.module';
import { PlacePhotosModule } from '@src/place-photos/place-photos.module';
import { RestaurantOrdersModule } from '@src/restaurant-orders/restaurant-orders.module';
import { EmployeeModule } from '@src/employees/employee.module';
import { DecimalResponseInterceptor } from '@src/prisma/decimal-response.interceptor';
import { AdminModule } from '@src/admin/admin.module';

@Module({
  imports: [
    UserModule,
    AuthModule,
    RestaurantModule,
    PaymentModule,
    OrderModule,
    RestaurantOrdersModule,
    OrderItemModule,
    MenuItemModule,
    DeliveryModule,
    PrismaModule,
    ChatModule,
    DiscoveryModule,
    SousLabModule,
    PlacePhotosModule,
    EmployeeModule,
    AdminModule,
  ],
  controllers: [
    AppController,
    RestaurantController,
    PaymentController,
    OrderItemController,
    OrderController,
    MenuItemController,
    DeliveryController,
  ],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: DecimalResponseInterceptor },
    PrismaService,
    RestaurantService,
    PaymentService,
    OrderService,
    MenuItemService,
    OrderItemService,
    DeliveryService,
  ],
})
export class AppModule {}
