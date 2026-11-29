import { Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@src/auth/use-cases/guards/jwt-auth.guard';
import { User } from '@src/user/decorators/user.decorator';
import { RestaurantOrdersService } from './restaurant-orders.service';

@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrderCheckoutController {
  constructor(private readonly service: RestaurantOrdersService) {}

  // Submits the buyer's cart order to the restaurant that owns its items.
  @Post(':id/checkout')
  checkout(@Param('id') id: string, @User('userId') userId: string) {
    return this.service.checkout(id, userId);
  }
}
