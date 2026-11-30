import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@src/prisma/prisma.service';
import { Weekday } from '@db/generated/prisma/client';

const WEEKDAYS = Object.values(Weekday);
const OFF_REASONS = ['on_leave', 'sick_leave', 'not_notified'];
const LEAVE_TYPES = ['pto', 'sick'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const include = {
  leaveRequests: {
    orderBy: { startsAt: 'desc' as const },
    select: { id: true, type: true, status: true, startsAt: true, endsAt: true },
  },
  shifts: { orderBy: { clockIn: 'desc' as const }, take: 1 },
  payrollAccounts: { where: { isActive: true }, select: { provider: true, lastFour: true } },
};

export interface EmployeeInput {
  name?: string;
  email?: string;
  birthday?: string | null;
  position?: string;
  payType?: string;
  payRate?: number;
  shiftDays?: Weekday[];
  shiftStart?: string | null;
  shiftEnd?: string | null;
  bankName?: string;
  bankAccount?: string;
}

type AdminEmployeeData = {
  name?: string;
  email?: string;
  position?: string;
  shiftDays?: Weekday[];
  shiftStart?: string | null;
  shiftEnd?: string | null;
};

type AdminEmployeeRecord = {
  id: string;
  restaurantId: string;
  name: string;
  email: string;
  position: string;
  shiftDays: Weekday[];
  shiftStart: string | null;
  shiftEnd: string | null;
  isActive: boolean;
  createdAt: Date;
  restaurant?: { name: string } | null;
};

@Injectable()
export class EmployeeService {
  constructor(private readonly prisma: PrismaService) {}

  private presentForAdmin(employee: AdminEmployeeRecord) {
    return {
      id: employee.id,
      restaurantId: employee.restaurantId,
      storeName: employee.restaurant?.name ?? '',
      name: employee.name,
      email: employee.email,
      position: employee.position,
      shiftDays: employee.shiftDays,
      shiftStart: employee.shiftStart,
      shiftEnd: employee.shiftEnd,
      isActive: employee.isActive,
      createdAt: employee.createdAt,
    };
  }

  async listAllForAdmin() {
    const employees = await this.prisma.employee.findMany({
      where: { isActive: true },
      select: {
        id: true,
        restaurantId: true,
        name: true,
        email: true,
        position: true,
        shiftDays: true,
        shiftStart: true,
        shiftEnd: true,
        isActive: true,
        createdAt: true,
        restaurant: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return employees.map(employee => this.presentForAdmin(employee));
  }

  async listStoreForAdmin(storeId: string) {
    const employees = await this.prisma.employee.findMany({
      where: { restaurantId: storeId, isActive: true },
      select: {
        id: true,
        restaurantId: true,
        name: true,
        email: true,
        position: true,
        shiftDays: true,
        shiftStart: true,
        shiftEnd: true,
        isActive: true,
        createdAt: true,
        restaurant: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return employees.map(employee => this.presentForAdmin(employee));
  }

  private parseAdmin(
    body: EmployeeInput,
    partial: false,
  ): AdminEmployeeData & { name: string; email: string };
  private parseAdmin(body: EmployeeInput, partial: true): AdminEmployeeData;
  private parseAdmin(body: EmployeeInput, partial: boolean): AdminEmployeeData {
    if (!body || typeof body !== 'object')
      throw new BadRequestException('Employee data is required');
    if (
      'birthday' in body ||
      'payType' in body ||
      'payRate' in body ||
      'bankName' in body ||
      'bankAccount' in body
    ) {
      throw new BadRequestException(
        'Admin employee changes cannot include private pay or personal information.',
      );
    }
    const data: AdminEmployeeData = {};
    if (!partial || body.name !== undefined) {
      if (typeof body.name !== 'string' || !body.name.trim()) {
        throw new BadRequestException('Employee name is required');
      }
      data.name = body.name.trim();
    }
    if (!partial || body.email !== undefined) {
      if (typeof body.email !== 'string' || !EMAIL.test(body.email.trim())) {
        throw new BadRequestException('A valid employee email is required');
      }
      data.email = body.email.trim().toLowerCase();
    }
    if (body.position !== undefined) {
      if (typeof body.position !== 'string' || !body.position.trim()) {
        throw new BadRequestException('Invalid role');
      }
      data.position = body.position.trim();
    } else if (!partial) {
      data.position = 'waiter';
    }
    if (body.shiftDays !== undefined) {
      if (!Array.isArray(body.shiftDays) || body.shiftDays.some(day => !WEEKDAYS.includes(day))) {
        throw new BadRequestException('Invalid shift days');
      }
      data.shiftDays = [...new Set(body.shiftDays)];
    } else if (!partial) {
      data.shiftDays = [];
    }
    for (const key of ['shiftStart', 'shiftEnd'] as const) {
      const value = body[key];
      if (value === undefined) {
        if (!partial) data[key] = null;
      } else if (value === null || value === '') {
        data[key] = null;
      } else if (typeof value === 'string' && TIME.test(value)) {
        data[key] = value;
      } else {
        throw new BadRequestException('Shift times must use HH:mm');
      }
    }
    return data;
  }

  async createForAdmin(storeId: string, body: EmployeeInput) {
    const store = await this.prisma.restaurant.findUnique({
      where: { id: storeId },
      select: { id: true },
    });
    if (!store) throw new NotFoundException('Store not found');
    const data = this.parseAdmin(body, false);
    const employee = await this.prisma.employee.create({
      data: { ...data, restaurant: { connect: { id: storeId } }, payType: 'hourly', payRate: 0 },
      select: {
        id: true,
        restaurantId: true,
        name: true,
        email: true,
        position: true,
        shiftDays: true,
        shiftStart: true,
        shiftEnd: true,
        isActive: true,
        createdAt: true,
        restaurant: { select: { name: true } },
      },
    });
    return this.presentForAdmin(employee);
  }

  async updateForAdmin(id: string, body: EmployeeInput) {
    const employee = await this.prisma.employee.findFirst({
      where: { id, isActive: true },
      select: { id: true },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    const data = this.parseAdmin(body, true);
    const updated = await this.prisma.employee.update({
      where: { id },
      data,
      select: {
        id: true,
        restaurantId: true,
        name: true,
        email: true,
        position: true,
        shiftDays: true,
        shiftStart: true,
        shiftEnd: true,
        isActive: true,
        createdAt: true,
        restaurant: { select: { name: true } },
      },
    });
    return this.presentForAdmin(updated);
  }

  async removeForAdmin(id: string) {
    const employee = await this.prisma.employee.findFirst({
      where: { id, isActive: true },
      select: { id: true },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    await this.prisma.workShift.updateMany({
      where: { employeeId: employee.id, clockOut: null },
      data: { clockOut: new Date() },
    });
    await this.prisma.employee.update({
      where: { id },
      data: { isActive: false, isWorking: false, offReason: null },
    });
    return { id, removed: true };
  }

  private async assertStore(storeId: string, ownerId: string) {
    const store = await this.prisma.restaurant.findFirst({ where: { id: storeId, ownerId } });
    if (!store) throw new NotFoundException('Store not found');
    return store;
  }

  private async findOwned(id: string, ownerId: string) {
    const employee = await this.prisma.employee.findFirst({
      where: { id, isActive: true, restaurant: { ownerId } },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  // The full account number is never returned, only its last four digits.
  private present(employee: any) {
    const { leaveRequests, shifts, payrollAccounts, ...rest } = employee;
    const last = shifts?.[0] ?? null;
    const account = payrollAccounts?.[0] ?? null;
    return {
      ...rest,
      leaveRequested: (leaveRequests ?? []).some((l: any) => l.status === 'pending'),
      leaves: leaveRequests ?? [],
      lastClockIn: last?.clockIn ?? null,
      lastClockOut: last?.clockOut ?? null,
      clockedIn: !!last && !last.clockOut,
      bankAccount: account ? { provider: account.provider, lastFour: account.lastFour } : null,
    };
  }

  private async load(id: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id }, include });
    return this.present(employee);
  }

  private parse(body: EmployeeInput, partial: boolean) {
    if (!body || typeof body !== 'object')
      throw new BadRequestException('Employee data is required');
    const data: Record<string, any> = {};
    if (!partial || body.name !== undefined) {
      if (typeof body.name !== 'string' || !body.name.trim()) {
        throw new BadRequestException('Employee name is required');
      }
      data.name = body.name.trim();
    }
    if (!partial || body.email !== undefined) {
      if (typeof body.email !== 'string' || !EMAIL.test(body.email.trim())) {
        throw new BadRequestException('A valid employee email is required');
      }
      data.email = body.email.trim().toLowerCase();
    }
    if (body.birthday !== undefined) {
      if (body.birthday === null || body.birthday === '') data.birthday = null;
      else {
        const birthday = new Date(`${body.birthday}T00:00:00.000Z`);
        if (Number.isNaN(birthday.getTime()) || birthday.getTime() > Date.now()) {
          throw new BadRequestException('Invalid birthday');
        }
        data.birthday = birthday;
      }
    } else if (!partial) {
      throw new BadRequestException('Employee birthday is required');
    }
    if (body.position !== undefined) {
      if (typeof body.position !== 'string' || !body.position.trim()) {
        throw new BadRequestException('Invalid role');
      }
      data.position = body.position.trim();
    }
    if (body.payType !== undefined) {
      if (!['hourly', 'salary'].includes(body.payType))
        throw new BadRequestException('Invalid pay type');
      data.payType = body.payType;
    }
    if (body.payRate !== undefined) {
      if (typeof body.payRate !== 'number' || !(body.payRate >= 0)) {
        throw new BadRequestException('Invalid pay rate');
      }
      data.payRate = body.payRate;
    }
    if (body.shiftDays !== undefined) {
      if (!Array.isArray(body.shiftDays) || body.shiftDays.some(d => !WEEKDAYS.includes(d))) {
        throw new BadRequestException('Invalid shift days');
      }
      data.shiftDays = [...new Set(body.shiftDays)];
    }
    for (const key of ['shiftStart', 'shiftEnd'] as const) {
      const value = body[key];
      if (value === undefined) continue;
      if (value === null || value === '') data[key] = null;
      else if (typeof value === 'string' && TIME.test(value)) data[key] = value;
      else throw new BadRequestException('Shift times must use HH:mm');
    }
    if (body.bankAccount !== undefined && body.bankAccount !== '') {
      if (typeof body.bankAccount !== 'string' || !/^\d{4,17}$/.test(body.bankAccount)) {
        throw new BadRequestException('Bank account must be 4 to 17 digits');
      }
    }
    return data;
  }

  async listByOwner(ownerId: string, userId: string) {
    if (ownerId !== userId) throw new NotFoundException('Owner not found');
    const employees = await this.prisma.employee.findMany({
      where: { isActive: true, restaurant: { ownerId } },
      include: { ...include, restaurant: { select: { name: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return employees.map(e => ({
      ...this.present(e),
      storeName: (e as any).restaurant?.name ?? '',
    }));
  }

  async list(storeId: string, ownerId: string) {
    await this.assertStore(storeId, ownerId);
    const employees = await this.prisma.employee.findMany({
      where: { restaurantId: storeId, isActive: true },
      include,
      orderBy: { createdAt: 'asc' },
    });
    return employees.map(e => this.present(e));
  }

  async create(storeId: string, ownerId: string, body: EmployeeInput) {
    await this.assertStore(storeId, ownerId);
    const data = this.parse(body, false);
    const employee = await this.prisma.$transaction(async tx => {
      const created = await tx.employee.create({
        data: {
          payType: 'hourly',
          payRate: 0,
          position: 'waiter',
          ...data,
          restaurantId: storeId,
        } as any,
      });
      if (body.bankAccount) {
        await this.saveAccount(tx, created.id, body.bankName, body.bankAccount);
      }
      return created;
    });
    return this.load(employee.id);
  }

  private async saveAccount(
    tx: any,
    employeeId: string,
    bankName: string | undefined,
    account: string,
  ) {
    const provider = (bankName || 'bank').trim() || 'bank';
    const taken = await tx.payrollAccount.findFirst({
      where: { provider, providerAccountId: account },
    });
    if (taken) throw new BadRequestException('That bank account is already registered');
    await tx.payrollAccount.updateMany({ where: { employeeId }, data: { isActive: false } });
    await tx.payrollAccount.create({
      data: { employeeId, provider, providerAccountId: account, lastFour: account.slice(-4) },
    });
  }

  async update(id: string, ownerId: string, body: EmployeeInput) {
    await this.findOwned(id, ownerId);
    const data = this.parse(body, true);
    await this.prisma.$transaction(async tx => {
      if (Object.keys(data).length) await tx.employee.update({ where: { id }, data });
      if (body.bankAccount) await this.saveAccount(tx, id, body.bankName, body.bankAccount);
    });
    return this.load(id);
  }

  async remove(id: string, ownerId: string) {
    const employee = await this.findOwned(id, ownerId);
    await this.prisma.workShift.updateMany({
      where: { employeeId: employee.id, clockOut: null },
      data: { clockOut: new Date() },
    });
    await this.prisma.employee.update({
      where: { id },
      data: { isActive: false, isWorking: false, offReason: null },
    });
    return { id, removed: true };
  }

  async setStatus(id: string, ownerId: string, body: { isWorking?: boolean; offReason?: string }) {
    await this.findOwned(id, ownerId);
    if (typeof body?.isWorking !== 'boolean')
      throw new BadRequestException('isWorking is required');
    if (!body.isWorking && !OFF_REASONS.includes(body.offReason as string)) {
      throw new BadRequestException('A reason is required when an employee is not working');
    }
    await this.prisma.employee.update({
      where: { id },
      data: {
        isWorking: body.isWorking,
        offReason: body.isWorking ? null : (body.offReason as any),
      },
    });
    return this.load(id);
  }

  async clockIn(id: string, ownerId: string) {
    await this.findOwned(id, ownerId);
    return this.doClockIn(id);
  }

  async clockOut(id: string, ownerId: string) {
    await this.findOwned(id, ownerId);
    return this.doClockOut(id);
  }

  private async doClockIn(id: string) {
    const open = await this.prisma.workShift.findFirst({
      where: { employeeId: id, clockOut: null },
    });
    if (open) throw new BadRequestException('Employee is already clocked in');
    await this.prisma.$transaction([
      this.prisma.workShift.create({ data: { employeeId: id, clockIn: new Date() } }),
      this.prisma.employee.update({ where: { id }, data: { isWorking: true, offReason: null } }),
    ]);
    return this.load(id);
  }

  private async doClockOut(id: string) {
    const open = await this.prisma.workShift.findFirst({
      where: { employeeId: id, clockOut: null },
    });
    if (!open) throw new BadRequestException('Employee is not clocked in');
    await this.prisma.$transaction([
      this.prisma.workShift.update({ where: { id: open.id }, data: { clockOut: new Date() } }),
      this.prisma.employee.update({ where: { id }, data: { isWorking: false, offReason: null } }),
    ]);
    return this.load(id);
  }

  async requestLeave(
    id: string,
    ownerId: string,
    body: { type?: string; startsAt?: string; endsAt?: string },
  ) {
    await this.findOwned(id, ownerId);
    return this.doRequestLeave(id, body);
  }

  private async doRequestLeave(
    id: string,
    body: { type?: string; startsAt?: string; endsAt?: string },
  ) {
    const startsAt = new Date(body?.startsAt ?? '');
    const endsAt = new Date(body?.endsAt ?? '');
    if (!LEAVE_TYPES.includes(body?.type as string))
      throw new BadRequestException('Invalid leave type');
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt < startsAt) {
      throw new BadRequestException('Invalid leave dates');
    }
    await this.prisma.leaveRequest.create({
      data: { employeeId: id, type: body.type as any, startsAt, endsAt },
    });
    return this.load(id);
  }

  // A user is an employee of every restaurant that has an active employee with the same email.
  private async findMine(userId: string, id?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    const rows = await this.prisma.employee.findMany({
      where: {
        isActive: true,
        ...(id ? { id } : {}),
        OR: [{ userId }, { email: { equals: user.email, mode: 'insensitive' } }],
      },
      include: { ...include, restaurant: { select: { name: true } } },
      orderBy: { createdAt: 'asc' },
    });
    for (const row of rows) {
      if (!row.userId) {
        await this.prisma.employee
          .update({ where: { id: row.id }, data: { userId } })
          .then(() => (row.userId = userId))
          .catch(() => undefined);
      }
    }
    return rows;
  }

  private async mineOrFail(id: string, userId: string) {
    const [row] = await this.findMine(userId, id);
    if (!row) throw new NotFoundException('Employee not found');
    return row;
  }

  async myWork(userId: string) {
    const rows = await this.findMine(userId);
    return rows.map(e => ({ ...this.present(e), storeName: (e as any).restaurant?.name ?? '' }));
  }

  async myClockIn(id: string, userId: string) {
    await this.mineOrFail(id, userId);
    return this.doClockIn(id);
  }

  async myClockOut(id: string, userId: string) {
    await this.mineOrFail(id, userId);
    return this.doClockOut(id);
  }

  async myLeave(
    id: string,
    userId: string,
    body: { type?: string; startsAt?: string; endsAt?: string },
  ) {
    await this.mineOrFail(id, userId);
    return this.doRequestLeave(id, body);
  }

  async myOrders(storeId: string, userId: string) {
    const rows = await this.findMine(userId);
    if (!rows.some(e => e.restaurantId === storeId)) throw new NotFoundException('Store not found');
    return this.prisma.order.findMany({
      where: {
        restaurantId: storeId,
        status: { in: ['pending', 'accepted', 'preparing', 'ready'] as any },
      },
      include: { orderItems: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async resolveLeave(id: string, ownerId: string, body: { status?: string; leaveId?: string }) {
    await this.findOwned(id, ownerId);
    if (!['approved', 'rejected'].includes(body?.status as string)) {
      throw new BadRequestException('Status must be approved or rejected');
    }
    await this.prisma.leaveRequest.updateMany({
      where: { employeeId: id, status: 'pending', ...(body.leaveId ? { id: body.leaveId } : {}) },
      data: { status: body.status as any },
    });
    return this.load(id);
  }
}
