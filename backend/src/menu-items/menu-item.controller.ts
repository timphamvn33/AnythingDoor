import { Body, Controller, Get, Param, Post, Delete, UseGuards } from '@nestjs/common';
import { MenuItemService } from './menu-item.service';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { JwtAuthGuard } from '@src/auth/use-cases/guards/jwt-auth.guard';
import { RolesGuard } from '@auth/use-cases/guards/roles.guard';
import { Role } from '@db/generated/prisma';
import { Roles } from '@auth/decorators/role.decorators';
import { User } from '../user/decorators/user.decorator';

@Controller('menu-items')
export class MenuItemController {
  constructor(private readonly menuItemService: MenuItemService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.restaurant_owner, Role.admin)
  @Post('create')
  createMenuItem(@Body() body: CreateMenuItemDto, @User() user: { userId: string; role: Role[] }) {
    return this.menuItemService.createMenuItem(body, user.userId, user.role.includes(Role.admin));
  }

  @Get('all')
  getAllMenuItem() {
    return this.menuItemService.findAllMenuItem();
  }

  @Get(':id')
  getMenuItemByID(@Param('id') id: string) {
    return this.menuItemService.findMenuItemById(id);
  }

  @Get('getAllItem/:id')
  getAllMenuItemByID(@Param('id') id: string) {
    return this.menuItemService.findAllMenuItemByRestaurantId(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.restaurant_owner, Role.admin)
  @Post('section/:storeId')
  renameSection(
    @Param('storeId') storeId: string,
    @User() user: { userId: string; role: Role[] },
    @Body() body: { section: string | null; title: string },
  ) {
    return this.menuItemService.renameSection(
      storeId,
      user.userId,
      body,
      user.role.includes(Role.admin),
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.restaurant_owner, Role.admin)
  @Delete('section/:storeId')
  deleteSection(
    @Param('storeId') storeId: string,
    @User() user: { userId: string; role: Role[] },
    @Body() body: { section: string | null },
  ) {
    return this.menuItemService.deleteSection(
      storeId,
      user.userId,
      body,
      user.role.includes(Role.admin),
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.restaurant_owner, Role.admin)
  @Post('update/:id')
  updateMenuItem(
    @Param('id') id: string,
    @User() user: { userId: string; role: Role[] },
    @Body() body: UpdateMenuItemDto,
  ) {
    return this.menuItemService.updateMenuItem(
      body,
      id,
      user.userId,
      user.role.includes(Role.admin),
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.admin, Role.restaurant_owner)
  @Delete(':id')
  deleteItem(@Param('id') id: string, @User() user: { userId: string; role: Role[] }) {
    return this.menuItemService.deleteMenuItemById(id, user.userId, user.role.includes(Role.admin));
  }
}
