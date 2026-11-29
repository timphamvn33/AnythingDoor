import { Module } from '@nestjs/common';
import { EmployeeController } from './employee.controller';
import { MyWorkController } from './my-work.controller';
import { EmployeeService } from './employee.service';
import { PrismaService } from '@src/prisma/prisma.service';

@Module({
  controllers: [EmployeeController, MyWorkController],
  providers: [EmployeeService, PrismaService],
})
export class EmployeeModule {}
