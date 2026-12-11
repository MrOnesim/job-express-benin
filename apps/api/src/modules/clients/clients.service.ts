/**
 * Job Express Bénin - Clients Service
 * Client-specific functionality: wallet, payment history, job funding
 */

import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, TransactionType, TransactionStatus, PaymentProvider, EscrowStatus, UserRole } from '@prisma/client';
import { ERROR_CODES, calculatePlatformFee, calculateWorkerAmount, formatCFA } from '@job-express/shared';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ClientsService {
  private readonly logger = new Logger(ClientsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Get client dashboard summary
   */
  async getDashboardSummary(clientId: string) {
    const [clientProfile, stats] = await Promise.all([
      this.prisma.clientProfile.findUnique({ where: { userId: clientId } }),
      this.getClientSpending(clientId),
    ]);

    const activeEscrows = await this.prisma.escrowAccount.count({
      where: { clientId, status: { in: [EscrowStatus.FUNDED, EscrowStatus.HELD] } },
    });

    const pendingJobs = await this.prisma.job.count({
      where: { clientId, status: { in: ['PUBLISHED', 'IN_PROGRESS', 'OPEN', 'ASSIGNED'] } },
    });

    return {
      profile: clientProfile,
      spending: stats,
      activeEscrows,
      pendingJobs,
    };
  }

  /**
   * Get client spending summary
   */
  async getClientSpending(clientId: string) {
    const [
      totalSpent,
      pendingEscrows,
      refundedAmount,
      transactionsByType,
    ] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: { userId: clientId, type: TransactionType.ESCROW_DEPOSIT, status: TransactionStatus.COMPLETED },
        _sum: { amount: true },
      }),
      this.prisma.escrowAccount.aggregate({
        where: { clientId, status: { in: [EscrowStatus.HELD, EscrowStatus.FUNDED] } },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { userId: clientId, type: TransactionType.ESCROW_REFUND, status: TransactionStatus.REFUNDED },
        _sum: { amount: true },
      }),
      this.prisma.transaction.groupBy({
        by: ['type', 'status'],
        where: { userId: clientId },
        _count: true,
        _sum: { amount: true },
      }),
    ]);

    return {
      totalSpent: totalSpent._sum.amount || 0,
      pendingEscrows: pendingEscrows._sum.amount || 0,
      refundedAmount: refundedAmount._sum.amount || 0,
      netSpent: (totalSpent._sum.amount || 0) - (refundedAmount._sum.amount || 0),
      byType: transactionsByType.reduce((acc, item) => {
        const key = `${item.type}_${item.status}`;
        acc[key] = { count: item._count, amount: item._sum.amount || 0 };
        return acc;
      }, {} as Record<string, { count: number; amount: number }>),
    };
  }

  /**
   * Get client transaction history
   */
  async getTransactions(clientId: string, page = 1, limit = 20, status?: TransactionStatus) {
    const where: Prisma.TransactionWhereInput = { userId: clientId };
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
   * Get client escrow accounts
   */
  async getEscrows(clientId: string, page = 1, limit = 20, status?: EscrowStatus) {
    const where: Prisma.EscrowAccountWhereInput = { clientId };
    if (status) where.status = status;

    const [escrows, total] = await Promise.all([
      this.prisma.escrowAccount.findMany({
        where,
        include: { job: { include: { selectedWorker: { select: { id: true, firstName: true, lastName: true } } } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.escrowAccount.count({ where }),
    ]);

    return {
      data: escrows,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Fund wallet (add money to platform wallet)
   */
  async fundWallet(clientId: string, amount: number, provider: PaymentProvider, phoneNumber: string) {
    if (amount < 500) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_INPUT, message: 'Minimum deposit is 500 FCFA' });
    }

    const idempotencyKey = `wallet_fund_${clientId}_${generateRandomString(8)}`;

    // Create pending transaction
    const transaction = await this.prisma.transaction.create({
      data: {
        userId: clientId,
        type: TransactionType.DEPOSIT,
        amount,
        status: TransactionStatus.PROCESSING,
        provider,
        description: `Wallet top-up via ${provider}`,
        idempotencyKey,
      },
    });

    // In a real implementation, this would call the payment provider
    // For now, we'll simulate the payment initiation
    return {
      transactionId: transaction.id,
      providerReference: `WL_${Date.now()}`,
      ussdCode: this.getUssdCode(provider, amount),
      message: 'Payment initiated. Complete via USSD or mobile money app.',
      amount,
    };
  }

  /**
   * Get wallet balance
   */
  async getWalletBalance(clientId: string) {
    // Wallet balance = total deposits - total escrow deposits - total withdrawals + refunds
    const [deposits, escrowDeposits, withdrawals, refunds] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: { userId: clientId, type: TransactionType.DEPOSIT, status: TransactionStatus.COMPLETED },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { userId: clientId, type: TransactionType.ESCROW_DEPOSIT, status: TransactionStatus.COMPLETED },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { userId: clientId, type: TransactionType.WITHDRAWAL, status: TransactionStatus.COMPLETED },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: { userId: clientId, type: TransactionType.ESCROW_REFUND, status: TransactionStatus.REFUNDED },
        _sum: { amount: true },
      }),
    ]);

    const balance = (deposits._sum.amount || 0) - (escrowDeposits._sum.amount || 0) - (withdrawals._sum.amount || 0) + (refunds._sum.amount || 0);

    return {
      balance: Math.max(0, balance),
      totalDeposited: deposits._sum.amount || 0,
      totalInEscrow: escrowDeposits._sum.amount || 0,
      totalWithdrawn: withdrawals._sum.amount || 0,
      totalRefunded: refunds._sum.amount || 0,
    };
  }

  /**
   * Get payment methods
   */
  async getPaymentMethods(clientId: string) {
    const clientProfile = await this.prisma.clientProfile.findUnique({
      where: { userId: clientId },
      select: { paymentMethods: true },
    });

    return clientProfile?.paymentMethods || [];
  }

  /**
   * Add payment method
   */
  async addPaymentMethod(clientId: string, method: { provider: PaymentProvider; phoneNumber: string; isDefault?: boolean }) {
    const clientProfile = await this.prisma.clientProfile.findUnique({
      where: { userId: clientId },
    });

    const methods = (clientProfile?.paymentMethods as any[]) || [];

    // Check if method already exists
    const exists = methods.some(m => m.provider === method.provider && m.phoneNumber === method.phoneNumber);
    if (exists) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_INPUT, message: 'Payment method already exists' });
    }

    // If this is default, remove default from others
    if (method.isDefault) {
      methods.forEach(m => { m.isDefault = false; });
    }

    const newMethod = {
      id: uuidv4(),
      provider: method.provider,
      phoneNumber: method.phoneNumber,
      isDefault: method.isDefault || methods.length === 0,
      createdAt: new Date(),
    };

    methods.push(newMethod);

    await this.prisma.clientProfile.update({
      where: { userId: clientId },
      data: { paymentMethods: methods },
    });

    return newMethod;
  }

  /**
   * Remove payment method
   */
  async removePaymentMethod(clientId: string, methodId: string) {
    const clientProfile = await this.prisma.clientProfile.findUnique({
      where: { userId: clientId },
    });

    const methods = (clientProfile?.paymentMethods as any[]) || [];
    const filtered = methods.filter(m => m.id !== methodId);

    // If we removed the default, set first remaining as default
    if (methods.find(m => m.id === methodId)?.isDefault && filtered.length > 0) {
      filtered[0].isDefault = true;
    }

    await this.prisma.clientProfile.update({
      where: { userId: clientId },
      data: { paymentMethods: filtered },
    });

    return { success: true };
  }

  /**
   * Get job funding status
   */
  async getJobFundingStatus(clientId: string, jobId: string) {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { escrowAccount: true },
    });

    if (!job) {
      throw new NotFoundException({ errorCode: ERROR_CODES.JOB_NOT_FOUND, message: 'Job not found' });
    }

    if (job.clientId !== clientId) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Not your job' });
    }

    return {
      jobId: job.id,
      jobTitle: job.title,
      budget: job.budget,
      isFunded: !!job.escrowAccount,
      escrow: job.escrowAccount
        ? {
            id: job.escrowAccount.id,
            status: job.escrowAccount.status,
            amount: job.escrowAccount.amount,
            platformFee: job.escrowAccount.platformFee,
            workerAmount: job.escrowAccount.workerAmount,
            fundedAt: job.escrowAccount.fundedAt,
            autoReleaseAt: job.escrowAccount.autoReleaseAt,
          }
        : null,
    };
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