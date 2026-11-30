import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RestaurantService } from './restaurant.service';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant-profile.dto';
import { JwtAuthGuard } from '@src/auth/use-cases/guards/jwt-auth.guard';
import { RolesGuard } from '@auth/use-cases/guards/roles.guard';
import { Role } from '@db/generated/prisma';
import { Roles } from '@auth/decorators/role.decorators';
import { User } from '../user/decorators/user.decorator';

@Controller('restaurant')
export class RestaurantController {
  constructor(private readonly restaurantService: RestaurantService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.restaurant_owner, Role.admin)
  @Post('create')
  createRestaurant(@User('userId') userId: string, @Body() body: CreateRestaurantDto) {
    return this.restaurantService.createRestaurant(body, userId);
  }

  @Get(':id')
  getRestaurantByID(@Param('id') id: string) {
    return this.restaurantService.findRestaurantById(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.restaurant_owner, Role.admin)
  @Get('owner/:id')
  getAllStoresByOwner(@Param('id') id: string, @User() user: { userId: string; role: Role[] }) {
    const isAdmin = user.role.includes(Role.admin);
    if (!isAdmin && id !== user.userId)
      throw new ForbiddenException('You can only view your own stores.');
    return isAdmin
      ? this.restaurantService.findAllRestaurants()
      : this.restaurantService.findRestaurantByOwner(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  @Get('admin/all')
  getAllRestaurants() {
    return this.restaurantService.findAllRestaurants();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.restaurant_owner, Role.admin)
  @Post('update/:id')
  updateRestaurant(
    @Param('id') id: string,
    @User() user: { userId: string; role: Role[] },
    @Body() body: UpdateRestaurantDto,
  ) {
    return this.restaurantService.updateRestaurant(
      id,
      user.userId,
      body,
      user.role.includes(Role.admin),
    );
  }

  // Only admin can delete the restaurant
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin)
  @Delete(':id')
  deleteRestaurant(@Param('id') id: string) {
    return this.restaurantService.deleteRestaurantById(id);
  }
}
