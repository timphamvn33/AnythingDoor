import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { EmployeeService, EmployeeInput } from './employee.service';
import { JwtAuthGuard } from '@src/auth/use-cases/guards/jwt-auth.guard';
import { RolesGuard } from '@auth/use-cases/guards/roles.guard';
import { Role } from '@db/generated/prisma';
import { Roles } from '@auth/decorators/role.decorators';
import { User } from '../user/decorators/user.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.restaurant_owner)
@Controller('employees')
export class EmployeeController {
  constructor(private readonly service: EmployeeService) {}

  @Get('owner/:ownerId')
  listByOwner(@Param('ownerId') ownerId: string, @User('userId') userId: string) {
    return this.service.listByOwner(ownerId, userId);
  }

  @Get('store/:storeId')
  list(@Param('storeId') storeId: string, @User('userId') userId: string) {
    return this.service.list(storeId, userId);
  }

  @Post('store/:storeId')
  create(
    @Param('storeId') storeId: string,
    @User('userId') userId: string,
    @Body() body: EmployeeInput,
  ) {
    return this.service.create(storeId, userId, body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @User('userId') userId: string, @Body() body: EmployeeInput) {
    return this.service.update(id, userId, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @User('userId') userId: string) {
    return this.service.remove(id, userId);
  }

  @Get('admin/all')
  @Roles(Role.admin)
  listAllForAdmin() {
    return this.service.listAllForAdmin();
  }

  @Get('admin/store/:storeId')
  @Roles(Role.admin)
  listStoreForAdmin(@Param('storeId') storeId: string) {
    return this.service.listStoreForAdmin(storeId);
  }

  @Post('admin/store/:storeId')
  @Roles(Role.admin)
  createForAdmin(@Param('storeId') storeId: string, @Body() body: EmployeeInput) {
    return this.service.createForAdmin(storeId, body);
  }

  @Patch('admin/:id')
  @Roles(Role.admin)
  updateForAdmin(@Param('id') id: string, @Body() body: EmployeeInput) {
    return this.service.updateForAdmin(id, body);
  }

  @Delete('admin/:id')
  @Roles(Role.admin)
  removeForAdmin(@Param('id') id: string) {
    return this.service.removeForAdmin(id);
  }

  @Post(':id/status')
  setStatus(
    @Param('id') id: string,
    @User('userId') userId: string,
    @Body() body: { isWorking?: boolean; offReason?: string },
  ) {
    return this.service.setStatus(id, userId, body);
  }

  @Post(':id/clock-in')
  clockIn(@Param('id') id: string, @User('userId') userId: string) {
    return this.service.clockIn(id, userId);
  }

  @Post(':id/clock-out')
  clockOut(@Param('id') id: string, @User('userId') userId: string) {
    return this.service.clockOut(id, userId);
  }

  @Post(':id/leave')
  requestLeave(
    @Param('id') id: string,
    @User('userId') userId: string,
    @Body() body: { type?: string; startsAt?: string; endsAt?: string },
  ) {
    return this.service.requestLeave(id, userId, body);
  }

  @Post(':id/leave/resolve')
  resolveLeave(
    @Param('id') id: string,
    @User('userId') userId: string,
    @Body() body: { status?: string; leaveId?: string },
  ) {
    return this.service.resolveLeave(id, userId, body);
  }
}
