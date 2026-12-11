/**
 * Job Express Bénin - Workers Service
 * Worker-specific functionality: earnings, withdrawals, transaction history
 */

import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, TransactionType, TransactionStatus, PaymentProvider, UserRole } from '@prisma/client';
import { ERROR_CODES, formatCFA } from '@job-express/shared';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class WorkersService {
  private readonly logger = new Logger(WorkersService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Get worker dashboard summary
   */
  async getDashboardSummary(workerId: string) {
    const [workerProfile, earnings] = await Promise.all([
      this.prisma.workerProfile.findUnique({ where: { userId: workerId } }),
      this.getWorkerEarnings(workerId),
    ]);

    const activeJobs = await this.prisma.job.count({
      where: {
        OR: [{ selectedWorkerId: workerId }, { workerId }],
        status: { in: ['IN_PROGRESS', 'ASSIGNED', 'OPEN'] },
      },
    });

    const completedJobs = await this.prisma.job.count({
      where: {
        OR: [{ selectedWorkerId: workerId }, { workerId }],
        status: 'COMPLETED',
      },
    });

    const pendingWithdrawals = await this.prisma.transaction.count({
      where: {
        userId: workerId,
        type: TransactionType.WITHDRAWAL,
        status: { in: [TransactionStatus.PROCESSING, TransactionStatus.PENDING] },
      },
    });

    return {
      profile: workerProfile,
      earnings,
      activeJobs,
      completedJobs,
      pendingWithdrawals,
    };
  }

  /**
   * Get worker earnings summary
   */
  async getWorkerEarnings(workerId: string) {
    const [
      totalEarnings,
      pendingEarnings,
      completedEarnings,
      totalWithdrawals,
      pendingWithdrawals,
      transactionsByType,
    ] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: { userId: workerId, type: TransactionType.ESCROW_RELEASE, status: TransactionStatus.COMPLETED },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { userId: workerId, type: TransactionType.ESCROW_RELEASE, status: TransactionStatus.PROCESSING },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { userId: workerId, type: TransactionType.ESCROW_RELEASE, status: TransactionStatus.COMPLETED },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { userId: workerId, type: TransactionType.WITHDRAWAL, status: TransactionStatus.COMPLETED },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { userId: workerId, type: TransactionType.WITHDRAWAL, status: TransactionStatus.PROCESSING },
        _sum: { amount: true },
      }),
      this.prisma.transaction.groupBy({
        by: ['type', 'status'],
        where: { userId: workerId },
        _count: true,
        _sum: { amount: true },
      }),
    ]);

    const availableBalance = (totalEarnings._sum.amount || 0) - (totalWithdrawals._sum.amount || 0);

    return {
      totalEarnings: totalEarnings._sum.amount || 0,
      pendingEarnings: pendingEarnings._sum.amount || 0,
      availableBalance: Math.max(0, availableBalance),
      totalWithdrawn: totalWithdrawals._sum.amount || 0,
      pendingWithdrawals: pendingWithdrawals._sum.amount || 0,
      byType: transactionsByType.reduce((acc, item) => {
        const key = `${item.type}_${item.status}`;
        acc[key] = { count: item._count, amount: item._sum.amount || 0 };
        return acc;
      }, {} as Record<string, { count: number; amount: number }>),
    };
  }

  /**
   * Get worker transaction history
   */
  async getTransactions(workerId: string, page = 1, limit = 20, status?: TransactionStatus) {
    const where: Prisma.TransactionWhereInput = { userId: workerId };
    if (status) where.status = status;

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        include: { job: { select: { id: true, title: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      data: transactions,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Get worker escrow accounts (jobs they worked on)
   */
  async getEscrows(workerId: string, page = 1, limit = 20) {
    const [escrows, total] = await Promise.all([
      this.prisma.escrowAccount.findMany({
        where: { workerId },
        include: { job: { include: { client: { select: { id: true, firstName: true, lastName: true } } } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.escrowAccount.count({ where: { workerId } }),
    ]);

    return {
      data: escrows,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Request withdrawal
   */
  async requestWithdrawal(workerId: string, amount: number, provider: PaymentProvider, phoneNumber: string) {
    // Check worker balance (completed jobs earnings - withdrawals)
    const earnings = await this.prisma.transaction.aggregate({
      where: {
        userId: workerId,
        type: TransactionType.ESCROW_RELEASE,
        status: TransactionStatus.COMPLETED,
      },
      _sum: { amount: true },
    });

    const withdrawals = await this.prisma.transaction.aggregate({
      where: {
        userId: workerId,
        type: TransactionType.WITHDRAWAL,
        status: { in: [TransactionStatus.COMPLETED, TransactionStatus.PROCESSING] },
      },
      _sum: { amount: true },
    });

    const availableBalance = (earnings._sum.amount || 0) - (withdrawals._sum.amount || 0);

    if (amount > availableBalance) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INSUFFICIENT_FUNDS, message: 'Insufficient balance' });
    }

    if (amount < 1000) {
      throw new BadRequestException({ errorCode: ERROR_CODES.MIN_WITHDRAWAL_NOT_MET, message: 'Minimum withdrawal is 1000 FCFA' });
    }

    // Create withdrawal transaction
    const idempotencyKey = `withdrawal_${workerId}_${generateRandomString(8)}`;
    const transaction = await this.prisma.transaction.create({
      data: {
        userId: workerId,
        type: TransactionType.WITHDRAWAL,
        amount,
        status: TransactionStatus.PROCESSING,
        provider,
        description: `Withdrawal to ${provider}`,
        idempotencyKey,
      },
    });

    // In a real implementation, this would call the payment provider
    // For now, we'll simulate the payment initiation
    return {
      transactionId: transaction.id,
      providerReference: `WD_${Date.now()}`,
      ussdCode: this.getUssdCode(provider, amount),
      message: 'Withdrawal initiated. Funds will be sent to your mobile money account.',
      amount,
    };
  }

  /**
   * Get withdrawal history
   */
  async getWithdrawals(workerId: string, page = 1, limit = 20) {
    const where: Prisma.TransactionWhereInput = {
      userId: workerId,
      type: TransactionType.WITHDRAWAL,
    };

    const [withdrawals, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      data: withdrawals,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Get payment methods
   */
  async getPaymentMethods(workerId: string) {
    // Workers don't have a separate payment methods table yet
    // They would use the same pattern as clients
    // For now, return empty array
    return [];
  }

  /**
   * Add payment method
   */
  async addPaymentMethod(workerId: string, method: { provider: PaymentProvider; phoneNumber: string; isDefault?: boolean }) {
    // This would need a WorkerProfile paymentMethods field
    // For now, just return success
    return { id: uuidv4(), ...method, createdAt: new Date() };
  }

  /**
   * Get earnings by period (for charts)
   */
  async getEarningsByPeriod(workerId: string, period: 'week' | 'month' | 'year' = 'month') {
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
    }

    const transactions = await this.prisma.transaction.findMany({
      where: {
        userId: workerId,
        type: TransactionType.ESCROW_RELEASE,
        status: TransactionStatus.COMPLETED,
        createdAt: { gte: startDate },
      },
      orderBy: { createdAt: 'asc' },
      select: { amount: true, createdAt: true },
    });

    // Group by day/week/month
    const grouped = new Map<string, { amount: number; count: number }>();

    for (const tx of transactions) {
      let key: string;
      const date = new Date(tx.createdAt);

      if (period === 'week') {
        key = date.toISOString().split('T')[0]; // Daily
      } else if (period === 'month') {
        key = date.toISOString().split('T')[0]; // Daily
      } else {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; // Monthly
      }

      const existing = grouped.get(key) || { amount: 0, count: 0 };
      existing.amount += tx.amount;
      existing.count += 1;
      grouped.set(key, existing);
    }

    return Array.from(grouped.entries())
      .map(([period, data]) => ({ period, ...data }))
      .sort((a, b) => a.period.localeCompare(b.period));
  }

  private getUssdCode(provider: PaymentProvider, amount: number): string {
    const codes: Record<string, string> = {
      MTN_MOBILE_MONEY: `*155*1*${amount}#`,
      MOOV_MONEY: `*155*1*${amount}#`,
      CELTIIS_CASH: `*177*1*${amount}#`,
    };
    return codes[provider] || '';
  }
}

function generateRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}