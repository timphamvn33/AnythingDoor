import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { EmployeeService } from './employee.service';
import { JwtAuthGuard } from '@src/auth/use-cases/guards/jwt-auth.guard';
import { User } from '../user/decorators/user.decorator';

// Any signed-in user whose email matches an employee record can use these.
@UseGuards(JwtAuthGuard)
@Controller('my-work')
export class MyWorkController {
  constructor(private readonly service: EmployeeService) {}

  @Get()
  list(@User('userId') userId: string) {
    return this.service.myWork(userId);
  }

  @Get('store/:storeId/orders')
  orders(@Param('storeId') storeId: string, @User('userId') userId: string) {
    return this.service.myOrders(storeId, userId);
  }

  @Post(':id/clock-in')
  clockIn(@Param('id') id: string, @User('userId') userId: string) {
    return this.service.myClockIn(id, userId);
  }

  @Post(':id/clock-out')
  clockOut(@Param('id') id: string, @User('userId') userId: string) {
    return this.service.myClockOut(id, userId);
  }

  @Post(':id/leave')
  leave(
    @Param('id') id: string,
    @User('userId') userId: string,
    @Body() body: { type?: string; startsAt?: string; endsAt?: string },
  ) {
    return this.service.myLeave(id, userId, body);
  }
}
