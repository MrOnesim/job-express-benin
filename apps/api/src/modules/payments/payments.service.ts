/**
 * Job Express Bénin - Payments Service
 * Payment processing orchestration
 */

import { Injectable, Logger, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaymentProviderFactory } from './providers/provider.factory';
import { EscrowService } from './escrow.service';
import { PaymentProvider, TransactionType, TransactionStatus, EscrowStatus } from '@prisma/client';
import { ERROR_CODES, generateRandomString } from '@job-express/shared';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    private providerFactory: PaymentProviderFactory,
    private escrowService: EscrowService,
  ) {}

  /**
   * Fund job escrow (client pays for job)
   */
  async fundJob(clientId: string, jobId: string, provider: PaymentProvider, phoneNumber: string, amount: number) {
    // Check if job exists and client owns it
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { escrowAccount: true },
    });

    if (!job) {
      throw new NotFoundException({ errorCode: ERROR_CODES.JOB_NOT_FOUND, message: 'Job not found' });
    }

    if (job.clientId !== clientId) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Not authorized' });
    }

    if (job.escrowAccount) {
      throw new BadRequestException({ errorCode: ERROR_CODES.ESCROW_ALREADY_FUNDED, message: 'Job already funded' });
    }

    // Validate amount matches job budget
    if (amount !== job.budget) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_INPUT, message: 'Amount must match job budget' });
    }

    // Generate idempotency key
    const idempotencyKey = `fund_${jobId}_${generateRandomString(8)}`;

    // Get payment provider
    const paymentProvider = this.providerFactory.getProvider(provider);

    // Initiate payment with provider
    const paymentResponse = await paymentProvider.initiatePayment({
      phoneNumber,
      amount,
      reference: `JOB_${jobId}`,
      description: `Payment for job: ${job.title}`,
      callbackUrl: `${process.env.API_URL}/api/v1/payments/webhook/${provider}`,
    });

    if (!paymentResponse.success) {
      throw new BadRequestException({ errorCode: ERROR_CODES.PAYMENT_FAILED, message: paymentResponse.message });
    }

    // Create pending transaction
    await this.prisma.transaction.create({
      data: {
        userId: clientId,
        jobId,
        type: TransactionType.ESCROW_DEPOSIT,
        amount,
        status: TransactionStatus.PROCESSING,
        provider,
        providerTransactionId: paymentResponse.transactionId,
        providerReference: paymentResponse.providerReference,
        description: `Escrow deposit for job: ${job.title}`,
        idempotencyKey,
      },
    });

    // Return payment info for client to complete (USSD, app, etc.)
    return {
      transactionId: paymentResponse.transactionId,
      providerReference: paymentResponse.providerReference,
      ussdCode: paymentResponse.ussdCode,
      message: paymentResponse.message,
      amount,
    };
  }

  /**
   * Handle payment webhook from provider
   */
  async handleWebhook(provider: PaymentProvider, payload: any, signature: string) {
    const paymentProvider = this.providerFactory.getProvider(provider);

    // Verify webhook signature
    if (!paymentProvider.verifyWebhook(payload, signature)) {
      this.logger.warn(`Invalid webhook signature from ${provider}`);
      throw new BadRequestException({ errorCode: ERROR_CODES.WEBHOOK_VERIFICATION_FAILED, message: 'Invalid signature' });
    }

    const webhook = paymentProvider.parseWebhook(payload);
    this.logger.log(`Webhook received from ${provider}: ${webhook.event} for ${webhook.transactionId}`);

    // Find transaction by provider transaction ID
    const transaction = await this.prisma.transaction.findFirst({
      where: { providerTransactionId: webhook.transactionId },
      include: { job: true },
    });

    if (!transaction) {
      this.logger.warn(`Transaction not found for provider ID: ${webhook.transactionId}`);
      return { success: false, message: 'Transaction not found' };
    }

    // Check idempotency
    if (transaction.status === TransactionStatus.COMPLETED && webhook.event === 'payment.completed') {
      this.logger.log(`Transaction ${transaction.id} already processed`);
      return { success: true, message: 'Already processed' };
    }

    // Handle different events
    switch (webhook.event) {
      case 'payment.completed':
        await this.handlePaymentCompleted(transaction, webhook);
        break;
      case 'payment.failed':
        await this.handlePaymentFailed(transaction, webhook);
        break;
      case 'refund.completed':
        await this.handleRefundCompleted(transaction, webhook);
        break;
      case 'refund.failed':
        await this.handleRefundFailed(transaction, webhook);
        break;
    }

    return { success: true };
  }

  private async handlePaymentCompleted(transaction: any, webhook: any) {
    // Update transaction
    await this.prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        status: TransactionStatus.COMPLETED,
        providerReference: webhook.providerTransactionId,
        processedAt: new Date(),
      },
    });

    // If this was an escrow deposit, fund the escrow
    if (transaction.type === TransactionType.ESCROW_DEPOSIT) {
      await this.escrowService.fundEscrow(
        transaction.jobId,
        transaction.userId,
        transaction.amount,
        transaction.provider,
        transaction.idempotencyKey
      );
    }
  }

  private async handlePaymentFailed(transaction: any, webhook: any) {
    await this.prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        status: TransactionStatus.FAILED,
        failedReason: webhook.metadata?.failure_reason || 'Payment failed',
      },
    });

    // Notify user
    await this.prisma.notification.create({
      data: {
        userId: transaction.userId,
        type: 'PAYMENT',
        title: 'Paiement échoué',
        message: `Votre paiement de ${transaction.amount} FCFA a échoué`,
        data: { transactionId: transaction.id, reason: webhook.metadata?.failure_reason },
      },
    });
  }

  private async handleRefundCompleted(transaction: any, webhook: any) {
    await this.prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        status: TransactionStatus.REFUNDED,
        processedAt: new Date(),
      },
    });
  }

  private async handleRefundFailed(transaction: any, webhook: any) {
    await this.prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        status: TransactionStatus.FAILED,
        failedReason: webhook.metadata?.failure_reason || 'Refund failed',
      },
    });
  }

  /**
   * Release payment to worker (client confirms completion)
   */
  async releasePayment(clientId: string, jobId: string) {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { escrowAccount: true },
    });

    if (!job) {
      throw new NotFoundException({ errorCode: ERROR_CODES.JOB_NOT_FOUND, message: 'Job not found' });
    }

    if (job.clientId !== clientId) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Not authorized' });
    }

    if (!job.escrowAccount) {
      throw new BadRequestException({ errorCode: ERROR_CODES.ESCROW_NOT_FUNDED, message: 'Job not funded' });
    }

    if (job.escrowAccount.status !== 'HELD') {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'Escrow not in releasable state' });
    }

    return this.escrowService.releaseEscrow(job.escrowAccount.id, jobId, 'CLIENT_CONFIRMATION');
  }

  /**
   * Worker requests release (marks job as completed)
   */
  async requestRelease(workerId: string, jobId: string) {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { escrowAccount: true },
    });

    if (!job) {
      throw new NotFoundException({ errorCode: ERROR_CODES.JOB_NOT_FOUND, message: 'Job not found' });
    }

    if (job.selectedWorkerId !== workerId && job.workerId !== workerId) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Not authorized' });
    }

    if (!job.escrowAccount) {
      throw new BadRequestException({ errorCode: ERROR_CODES.ESCROW_NOT_FUNDED, message: 'Job not funded' });
    }

    if (job.escrowAccount.status !== 'HELD') {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'Escrow not in releasable state' });
    }

    // Update job status to COMPLETED
    await this.prisma.job.update({
      where: { id: jobId },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });

    return this.escrowService.releaseEscrow(job.escrowAccount.id, jobId, 'WORKER_COMPLETION');
  }

  /**
   * Request refund (client or admin)
   */
  async requestRefund(userId: string, jobId: string, reason: string, isAdmin = false) {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { escrowAccount: true },
    });

    if (!job) {
      throw new NotFoundException({ errorCode: ERROR_CODES.JOB_NOT_FOUND, message: 'Job not found' });
    }

    if (!isAdmin && job.clientId !== userId) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Not authorized' });
    }

    if (!job.escrowAccount) {
      throw new BadRequestException({ errorCode: ERROR_CODES.ESCROW_NOT_FUNDED, message: 'No escrow to refund' });
    }

    return this.escrowService.refundEscrow(job.escrowAccount.id, jobId, reason, isAdmin ? userId : undefined);
  }

  /**
   * Get user transactions
   */
  async getUserTransactions(userId: string, page = 1, limit = 20) {
    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { job: { select: { id: true, title: true } } },
      }),
      this.prisma.transaction.count({ where: { userId } }),
    ]);

    return { data: transactions, meta: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page < Math.ceil(total / limit), hasPrev: page > 1 } };
  }

  /**
   * Get transaction by ID
   */
  async getTransactionById(id: string) {
    return this.prisma.transaction.findUnique({ where: { id } });
  }

  /**
   * Worker withdrawal request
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

    // Process with provider
    const paymentProvider = this.providerFactory.getProvider(provider);
    const response = await paymentProvider.initiatePayment({
      phoneNumber,
      amount,
      reference: `WITHDRAWAL_${transaction.id}`,
      description: `Withdrawal for worker`,
      callbackUrl: `${process.env.API_URL}/api/v1/payments/webhook/${provider}`,
    });

    if (!response.success) {
      await this.prisma.transaction.update({
        where: { id: transaction.id },
        data: { status: TransactionStatus.FAILED, failedReason: response.message },
      });
      throw new BadRequestException({ errorCode: ERROR_CODES.PAYMENT_FAILED, message: response.message });
    }

    // Update transaction with provider reference
    await this.prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        providerTransactionId: response.transactionId,
        providerReference: response.providerReference,
      },
    });

    return { transactionId: transaction.id, providerReference: response.providerReference };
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
      availableBalance,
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
}