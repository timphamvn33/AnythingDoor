import { BadRequestException, Body, Controller, Post, UseGuards } from '@nestjs/common';
import { Role } from '@db/generated/prisma/client';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcrypt';
import { isEmail } from 'class-validator';
import { JwtAuthGuard } from '@auth/use-cases/guards/jwt-auth.guard';
import { Roles } from '@auth/decorators/role.decorators';
import { RolesGuard } from '@auth/use-cases/guards/roles.guard';
import { PrismaService } from '@src/prisma/prisma.service';

type AccountRequest = {
  accounts?: { email?: string; role?: string }[];
};

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.admin)
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('accounts')
  async createAccounts(@Body() body: AccountRequest) {
    const accounts = body?.accounts;
    if (!Array.isArray(accounts) || accounts.length < 1 || accounts.length > 50) {
      throw new BadRequestException('Create between 1 and 50 accounts.');
    }

    const normalized = accounts.map(account => {
      const email = typeof account?.email === 'string' ? account.email.trim().toLowerCase() : '';
      const role = account?.role;
      if (!isEmail(email)) throw new BadRequestException('Enter a valid email for every account.');
      if (role !== Role.driver && role !== Role.restaurant_owner) {
        throw new BadRequestException('Account roles must be driver or restaurant owner.');
      }
      return { email, role };
    });

    const emails = normalized.map(account => account.email);
    if (new Set(emails).size !== emails.length) {
      throw new BadRequestException('Each account must have a different email address.');
    }

    return this.prisma.$transaction(async tx => {
      const existing = await tx.user.findMany({
        where: { email: { in: emails, mode: 'insensitive' } },
        select: { email: true },
      });
      if (existing.length) {
        throw new BadRequestException(
          `Email already in use: ${existing.map(user => user.email).join(', ')}`,
        );
      }

      const created: {
        id: string;
        email: string;
        role: Role[];
        temporaryPassword: string;
      }[] = [];
      for (const account of normalized) {
        const temporaryPassword = randomBytes(15).toString('base64url');
        const user = await tx.user.create({
          data: {
            email: account.email,
            name: account.email.split('@')[0],
            password: await bcrypt.hash(temporaryPassword, 10),
            role: [account.role],
          },
          select: { id: true, email: true, role: true },
        });
        created.push({ ...user, temporaryPassword });
      }
      return { accounts: created };
    });
  }
}
