/**
 * Job Express Bénin - Escrow Service
 * Escrow account management for secure payments
 */

import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { EscrowStatus, TransactionType, TransactionStatus, PaymentProvider, ReleaseTrigger } from '@prisma/client';
import { ERROR_CODES, calculatePlatformFee, calculateWorkerAmount } from '@job-express/shared';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class EscrowService {
  private readonly logger = new Logger(EscrowService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Create and fund escrow account for a job
   */
  async fundEscrow(jobId: string, clientId: string, amount: number, provider: PaymentProvider, idempotencyKey: string) {
    // Check if escrow already exists
    const existingEscrow = await this.prisma.escrowAccount.findUnique({ where: { jobId } });
    if (existingEscrow) {
      throw new BadRequestException({
        errorCode: ERROR_CODES.ESCROW_ALREADY_FUNDED,
        message: 'Escrow already funded for this job',
      });
    }

    // Verify job exists and belongs to client
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { client: true },
    });

    if (!job) {
      throw new NotFoundException({ errorCode: ERROR_CODES.JOB_NOT_FOUND, message: 'Job not found' });
    }

    if (job.clientId !== clientId) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Not authorized' });
    }

    if (job.status !== 'PUBLISHED' && job.status !== 'IN_PROGRESS' && job.status !== 'OPEN' && job.status !== 'ASSIGNED') {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'Job not in valid state for funding' });
    }

    // Calculate platform fee
    const platformFee = calculatePlatformFee(amount);
    const workerAmount = calculateWorkerAmount(amount);

    // Create escrow account
    const escrow = await this.prisma.escrowAccount.create({
      data: {
        jobId,
        clientId,
        amount,
        platformFee,
        workerAmount,
        status: EscrowStatus.FUNDED,
        fundedAt: new Date(),
        paymentProvider: provider,
        autoReleaseAt: new Date(Date.now() + 48 * 60 * 60 * 1000), // 48 hours
      },
    });

    // Create transaction record for escrow deposit
    await this.prisma.transaction.create({
      data: {
        userId: clientId,
        jobId,
        type: TransactionType.ESCROW_DEPOSIT,
        amount,
        status: TransactionStatus.COMPLETED,
        provider,
        description: `Escrow deposit for job: ${job.title}`,
        escrowAccountId: escrow.id,
        idempotencyKey,
        processedAt: new Date(),
      },
    });

    // Create platform fee transaction
    if (platformFee > 0) {
      await this.prisma.transaction.create({
        data: {
          userId: clientId,
          jobId,
          type: TransactionType.PLATFORM_FEE,
          amount: platformFee,
          status: TransactionStatus.COMPLETED,
          provider,
          description: `Platform fee for job: ${job.title}`,
          escrowAccountId: escrow.id,
          idempotencyKey: `${idempotencyKey}_fee`,
          processedAt: new Date(),
        },
      });
    }

    // Update escrow status to HELD
    await this.prisma.escrowAccount.update({
      where: { id: escrow.id },
      data: { status: EscrowStatus.HELD },
    });

    this.logger.log(`Escrow funded: ${escrow.id} for job ${jobId} - Amount: ${amount} FCFA`);
    return escrow;
  }

  /**
   * Release escrow to worker
   */
  async releaseEscrow(escrowId: string, jobId: string, triggeredBy: ReleaseTrigger) {
    const escrow = await this.prisma.escrowAccount.findUnique({
      where: { id: escrowId },
      include: { job: true },
    });

    if (!escrow) {
      throw new NotFoundException({ errorCode: ERROR_CODES.ESCROW_NOT_FOUND, message: 'Escrow account not found' });
    }

    if (escrow.jobId !== jobId) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_INPUT, message: 'Escrow does not belong to this job' });
    }

    if (escrow.status !== EscrowStatus.HELD && escrow.status !== EscrowStatus.FUNDED) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'Escrow not in releasable state' });
    }

    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { selectedWorker: true },
    });

    if (!job || !job.selectedWorkerId) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'No worker assigned to job' });
    }

    // Update escrow
    await this.prisma.escrowAccount.update({
      where: { id: escrowId },
      data: {
        status: EscrowStatus.RELEASED,
        releasedAt: new Date(),
        releaseTriggeredBy: triggeredBy,
        workerId: job.selectedWorkerId,
      },
    });

    // Create release transaction
    const idempotencyKey = `release_${escrowId}_${Date.now()}`;
    await this.prisma.transaction.create({
      data: {
        userId: job.selectedWorkerId,
        jobId,
        type: TransactionType.ESCROW_RELEASE,
        amount: escrow.workerAmount,
        status: TransactionStatus.COMPLETED,
        provider: escrow.paymentProvider || PaymentProvider.MTN_MOBILE_MONEY,
        description: `Payment for completed job: ${job.title}`,
        escrowAccountId: escrowId,
        idempotencyKey,
        processedAt: new Date(),
      },
    });

    // Update worker stats
    await this.prisma.workerProfile.update({
      where: { userId: job.selectedWorkerId },
      data: { completedJobsCount: { increment: 1 } },
    });

    // Update client stats
    await this.prisma.clientProfile.update({
      where: { userId: job.clientId },
      data: { totalSpent: { increment: escrow.amount } },
    });

    // Create notification for worker
    await this.prisma.notification.create({
      data: {
        userId: job.selectedWorkerId,
        type: 'PAYMENT_RELEASED',
        title: 'Paiement reçu',
        message: `Vous avez reçu ${escrow.workerAmount} FCFA pour la mission "${job.title}"`,
        data: { escrowId: escrow.id, jobId: job.id, amount: escrow.workerAmount },
      },
    });

    this.logger.log(`Escrow released: ${escrowId} to worker ${job.selectedWorkerId} - Amount: ${escrow.workerAmount} FCFA`);
    return { success: true, amount: escrow.workerAmount };
  }

  /**
   * Refund escrow to client
   */
  async refundEscrow(escrowId: string, jobId: string, reason: string, adminId?: string) {
    const escrow = await this.prisma.escrowAccount.findUnique({
      where: { id: escrowId },
      include: { job: true },
    });

    if (!escrow) {
      throw new NotFoundException({ errorCode: ERROR_CODES.ESCROW_NOT_FOUND, message: 'Escrow account not found' });
    }

    if (escrow.jobId !== jobId) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_INPUT, message: 'Escrow does not belong to this job' });
    }

    if (escrow.status === EscrowStatus.REFUNDED) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'Escrow already refunded' });
    }

    // Update escrow
    await this.prisma.escrowAccount.update({
      where: { id: escrowId },
      data: {
        status: EscrowStatus.REFUNDED,
        refundedAt: new Date(),
      },
    });

    // Create refund transaction
    const idempotencyKey = `refund_${escrowId}_${Date.now()}`;
    await this.prisma.transaction.create({
      data: {
        userId: escrow.clientId,
        jobId,
        type: TransactionType.ESCROW_REFUND,
        amount: escrow.amount,
        status: TransactionStatus.REFUNDED,
        provider: escrow.paymentProvider || PaymentProvider.MTN_MOBILE_MONEY,
        description: `Refund for job: ${escrow.job.title}. Reason: ${reason}`,
        escrowAccountId: escrowId,
        idempotencyKey,
        processedAt: new Date(),
      },
    });

    // If admin refund, log audit
    if (adminId) {
      await this.prisma.adminAuditLog.create({
        data: {
          adminId,
          action: 'REFUND_ESCROW',
          entityType: 'EscrowAccount',
          entityId: escrowId,
          newData: { status: EscrowStatus.REFUNDED, reason },
        },
      });
    }

    // Create notification for client
    await this.prisma.notification.create({
      data: {
        userId: escrow.clientId,
        type: 'PAYMENT_RECEIVED',
        title: 'Remboursement effectué',
        message: `Votre paiement de ${escrow.amount} FCFA pour la mission "${escrow.job.title}" a été remboursé`,
        data: { escrowId: escrow.id, jobId: escrow.jobId, amount: escrow.amount, reason },
      },
    });

    this.logger.log(`Escrow refunded: ${escrowId} to client ${escrow.clientId} - Amount: ${escrow.amount} FCFA`);
    return { success: true, amount: escrow.amount };
  }

  /**
   * Get escrow by job ID
   */
  async getByJobId(jobId: string) {
    return this.prisma.escrowAccount.findUnique({
      where: { jobId },
      include: { job: true },
    });
  }

  /**
   * Get escrow by ID
   */
  async getById(escrowId: string) {
    return this.prisma.escrowAccount.findUnique({
      where: { id: escrowId },
      include: { job: true, client: true, worker: true, transactions: true },
    });
  }

  /**
   * Auto-release escrow after timeout (cron job)
   */
  async autoReleaseExpiredEscrows() {
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000); // 48 hours

    const expiredEscrows = await this.prisma.escrowAccount.findMany({
      where: {
        status: EscrowStatus.HELD,
        fundedAt: { lt: cutoff },
        job: { status: 'COMPLETED' },
      },
      include: { job: true },
    });

    let releasedCount = 0;
    for (const escrow of expiredEscrows) {
      try {
        await this.releaseEscrow(escrow.id, escrow.jobId, ReleaseTrigger.AUTO_RELEASE);
        releasedCount++;
        this.logger.log(`Auto-released escrow: ${escrow.id}`);
      } catch (error) {
        this.logger.error(`Failed to auto-release escrow ${escrow.id}: ${error.message}`);
      }
    }

    return releasedCount;
  }

  /**
   * Get escrows for a user (client or worker)
   */
  async getUserEscrows(userId: string, role: 'CLIENT' | 'WORKER', page = 1, limit = 20) {
    const where = role === 'CLIENT'
      ? { clientId: userId }
      : { workerId: userId };

    const [escrows, total] = await Promise.all([
      this.prisma.escrowAccount.findMany({
        where,
        include: { job: true },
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
}