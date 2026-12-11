/**
 * Job Express Bénin - Disputes Service
 * Dispute management for escrow payments
 */

import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, DisputeStatus, DisputeReason, TransactionType, TransactionStatus, PaymentProvider, EscrowStatus, ReleaseTrigger, UserRole } from '@prisma/client';
import { ERROR_CODES, calculatePlatformFee, calculateWorkerAmount } from '@job-express/shared';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class DisputesService {
  private readonly logger = new Logger(DisputesService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Create a new dispute
   */
  async createDispute(userId: string, jobId: string, reason: DisputeReason, description: string) {
    // Verify job exists
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { escrowAccount: true },
    });

    if (!job) {
      throw new NotFoundException({ errorCode: ERROR_CODES.JOB_NOT_FOUND, message: 'Job not found' });
    }

    // Check if user is part of this job (client or worker)
    const isClient = job.clientId === userId;
    const isWorker = job.selectedWorkerId === userId || job.workerId === userId;

    if (!isClient && !isWorker) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Not authorized to dispute this job' });
    }

    // Check if escrow exists and is in a disputable state
    if (!job.escrowAccount) {
      throw new BadRequestException({ errorCode: ERROR_CODES.ESCROW_NOT_FOUND, message: 'No escrow account for this job' });
    }

    if (job.escrowAccount.status !== EscrowStatus.HELD && job.escrowAccount.status !== EscrowStatus.FUNDED) {
      throw new BadRequestException({ errorCode: ERROR_CODES.CANNOT_RAISE_DISPUTE, message: 'Escrow not in a disputable state' });
    }

    // Check if dispute already exists
    const existingDispute = await this.prisma.dispute.findFirst({
      where: { escrowAccountId: job.escrowAccount.id, status: { not: DisputeStatus.CLOSED } },
    });

    if (existingDispute) {
      throw new BadRequestException({ errorCode: ERROR_CODES.DISPUTE_ALREADY_EXISTS, message: 'Dispute already exists for this escrow' });
    }

    // Create dispute
    const dispute = await this.prisma.dispute.create({
      data: {
        escrowAccountId: job.escrowAccount.id,
        jobId,
        raisedBy: userId,
        reason,
        description,
        status: DisputeStatus.OPEN,
      },
      include: {
        escrowAccount: true,
        job: { include: { client: true, selectedWorker: true } },
        raisedByUser: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    // Update escrow status to DISPUTED
    await this.prisma.escrowAccount.update({
      where: { id: job.escrowAccount.id },
      data: { status: EscrowStatus.DISPUTED, disputeId: dispute.id },
    });

    // Update job status to DISPUTED
    await this.prisma.job.update({
      where: { id: jobId },
      data: { status: 'DISPUTED' },
    });

    // Create notifications for both parties
    const otherPartyId = isClient ? (job.selectedWorkerId || job.workerId) : job.clientId;
    if (otherPartyId) {
      await this.prisma.notification.create({
        data: {
          userId: otherPartyId,
          type: 'DISPUTE_CREATED',
          title: 'Litige créé',
          message: `Un litige a été ouvert pour la mission "${job.title}"`,
          data: { disputeId: dispute.id, jobId: job.id, reason },
        },
      });
    }

    // Notify the user who created the dispute
    await this.prisma.notification.create({
      data: {
        userId,
        type: 'DISPUTE_CREATED',
        title: 'Litige créé',
        message: `Vous avez ouvert un litige pour la mission "${job.title}"`,
        data: { disputeId: dispute.id, jobId: job.id, reason },
      },
    });

    this.logger.log(`Dispute created: ${dispute.id} for job ${jobId} by user ${userId}`);
    return dispute;
  }

  /**
   * Submit evidence for a dispute
   */
  async submitEvidence(userId: string, disputeId: string, type: string, content: string, description?: string) {
    const dispute = await this.prisma.dispute.findUnique({
      where: { id: disputeId },
      include: { escrowAccount: true, job: true },
    });

    if (!dispute) {
      throw new NotFoundException({ errorCode: ERROR_CODES.DISPUTE_NOT_FOUND, message: 'Dispute not found' });
    }

    // Check if user is part of this dispute
    const isClient = dispute.job.clientId === userId;
    const isWorker = dispute.job.selectedWorkerId === userId || dispute.job.workerId === userId;

    if (!isClient && !isWorker) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Not authorized to submit evidence for this dispute' });
    }

    // Check if dispute is still open
    if (dispute.status !== DisputeStatus.OPEN && dispute.status !== DisputeStatus.UNDER_REVIEW) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'Cannot submit evidence to closed dispute' });
    }

    // Create evidence
    const evidence = await this.prisma.disputeEvidence.create({
      data: {
        disputeId,
        submittedBy: userId,
        type,
        content,
        description,
      },
      include: { submittedByUser: { select: { id: true, firstName: true, lastName: true } } },
    });

    // Update dispute status to UNDER_REVIEW if it was OPEN
    if (dispute.status === DisputeStatus.OPEN) {
      await this.prisma.dispute.update({
        where: { id: disputeId },
        data: { status: DisputeStatus.UNDER_REVIEW },
      });
    }

    // Notify the other party
    const otherPartyId = isClient ? (dispute.job.selectedWorkerId || dispute.job.workerId) : dispute.job.clientId;
    if (otherPartyId) {
      await this.prisma.notification.create({
        data: {
          userId: otherPartyId,
          type: 'DISPUTE_CREATED',
          title: 'Nouvelle preuve déposée',
          message: `Une nouvelle preuve a été déposée pour le litige sur "${dispute.job.title}"`,
          data: { disputeId, evidenceId: evidence.id },
        },
      });
    }

    this.logger.log(`Evidence submitted: ${evidence.id} for dispute ${disputeId} by user ${userId}`);
    return evidence;
  }

  /**
   * Get dispute by ID
   */
  async getDisputeById(disputeId: string, userId: string, userRole: UserRole) {
    const dispute = await this.prisma.dispute.findUnique({
      where: { id: disputeId },
      include: {
        escrowAccount: true,
        job: {
          include: {
            client: { select: { id: true, firstName: true, lastName: true } },
            selectedWorker: { select: { id: true, firstName: true, lastName: true } },
          },
        },
        raisedByUser: { select: { id: true, firstName: true, lastName: true } },
        resolvedByUser: { select: { id: true, firstName: true, lastName: true } },
        evidence: {
          include: { submittedByUser: { select: { id: true, firstName: true, lastName: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!dispute) {
      throw new NotFoundException({ errorCode: ERROR_CODES.DISPUTE_NOT_FOUND, message: 'Dispute not found' });
    }

    // Check authorization
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.MODERATOR;
    const isParticipant = dispute.job.clientId === userId || dispute.job.selectedWorkerId === userId || dispute.job.workerId === userId;

    if (!isAdmin && !isParticipant) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Access denied' });
    }

    return dispute;
  }

  /**
   * Get user disputes
   */
  async getUserDisputes(userId: string, role: 'CLIENT' | 'WORKER', page = 1, limit = 20) {
    const where = role === 'CLIENT'
      ? { job: { clientId: userId } }
      : {
          OR: [
            { job: { selectedWorkerId: userId } },
            { job: { workerId: userId } },
          ],
        };

    const [disputes, total] = await Promise.all([
      this.prisma.dispute.findMany({
        where,
        include: {
          job: { select: { id: true, title: true } },
          escrowAccount: { select: { amount: true, status: true } },
          raisedByUser: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.dispute.count({ where }),
    ]);

    return {
      data: disputes,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Resolve dispute (admin only)
   */
  async resolveDispute(adminId: string, disputeId: string, resolution: {
    winner: 'WORKER' | 'CLIENT' | 'SPLIT';
    workerAmount: number;
    clientAmount: number;
    reasoning: string;
  }) {
    const dispute = await this.prisma.dispute.findUnique({
      where: { id: disputeId },
      include: { escrowAccount: true, job: { include: { client: true, selectedWorker: true } } },
    });

    if (!dispute) {
      throw new NotFoundException({ errorCode: ERROR_CODES.DISPUTE_NOT_FOUND, message: 'Dispute not found' });
    }

    if (dispute.status === DisputeStatus.CLOSED || dispute.status === DisputeStatus.RESOLVED_CLIENT || dispute.status === DisputeStatus.RESOLVED_WORKER || dispute.status === DisputeStatus.RESOLVED_SPLIT) {
      throw new BadRequestException({ errorCode: ERROR_CODES.DISPUTE_ALREADY_RESOLVED, message: 'Dispute already resolved' });
    }

    const escrow = dispute.escrowAccount;
    const job = dispute.job;

    // Validate amounts
    if (resolution.workerAmount + resolution.clientAmount !== escrow.amount) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_INPUT, message: 'Amounts must sum to escrow total' });
    }

    // Update dispute
    const resolvedDispute = await this.prisma.dispute.update({
      where: { id: disputeId },
      data: {
        status: resolution.winner === 'WORKER' ? DisputeStatus.RESOLVED_WORKER
          : resolution.winner === 'CLIENT' ? DisputeStatus.RESOLVED_CLIENT
          : DisputeStatus.RESOLVED_SPLIT,
        resolution: {
          winner: resolution.winner,
          workerAmount: resolution.workerAmount,
          clientAmount: resolution.clientAmount,
          reasoning: resolution.reasoning,
          resolvedAt: new Date(),
          resolvedBy: adminId,
        },
        resolvedAt: new Date(),
        resolvedBy: adminId,
      },
      include: { escrowAccount: true, job: true },
    });

    // Process refund/release based on resolution
    if (resolution.winner === 'WORKER' && resolution.workerAmount > 0) {
      // Release to worker
      await this.prisma.escrowAccount.update({
        where: { id: escrow.id },
        data: {
          status: EscrowStatus.RELEASED,
          releasedAt: new Date(),
          releaseTriggeredBy: ReleaseTrigger.DISPUTE_RESOLUTION,
          workerId: job.selectedWorkerId,
        },
      });

      await this.prisma.transaction.create({
        data: {
          userId: job.selectedWorkerId!,
          jobId: job.id,
          type: TransactionType.ESCROW_RELEASE,
          amount: resolution.workerAmount,
          status: TransactionStatus.COMPLETED,
          provider: escrow.paymentProvider || PaymentProvider.MTN_MOBILE_MONEY,
          description: `Dispute resolution payment for job: ${job.title}`,
          escrowAccountId: escrow.id,
          idempotencyKey: `dispute_release_${disputeId}_${Date.now()}`,
          processedAt: new Date(),
        },
      });

      // Update worker stats
      await this.prisma.workerProfile.update({
        where: { userId: job.selectedWorkerId! },
        data: { completedJobsCount: { increment: 1 } },
      });

      // Notify worker
      await this.prisma.notification.create({
        data: {
          userId: job.selectedWorkerId!,
          type: 'DISPUTE_RESOLVED',
          title: 'Litige résolu en votre faveur',
          message: `Le litige pour "${job.title}" a été résolu. Vous recevez ${resolution.workerAmount} FCFA`,
          data: { disputeId, jobId: job.id, amount: resolution.workerAmount },
        },
      });
    }

    if (resolution.winner === 'CLIENT' && resolution.clientAmount > 0) {
      // Refund to client
      await this.prisma.escrowAccount.update({
        where: { id: escrow.id },
        data: { status: EscrowStatus.REFUNDED, refundedAt: new Date() },
      });

      await this.prisma.transaction.create({
        data: {
          userId: job.clientId,
          jobId: job.id,
          type: TransactionType.ESCROW_REFUND,
          amount: resolution.clientAmount,
          status: TransactionStatus.REFUNDED,
          provider: escrow.paymentProvider || PaymentProvider.MTN_MOBILE_MONEY,
          description: `Dispute resolution refund for job: ${job.title}`,
          escrowAccountId: escrow.id,
          idempotencyKey: `dispute_refund_${disputeId}_${Date.now()}`,
          processedAt: new Date(),
        },
      });

      // Notify client
      await this.prisma.notification.create({
        data: {
          userId: job.clientId,
          type: 'DISPUTE_RESOLVED',
          title: 'Litige résolu en votre faveur',
          message: `Le litige pour "${job.title}" a été résolu. Vous êtes remboursé de ${resolution.clientAmount} FCFA`,
          data: { disputeId, jobId: job.id, amount: resolution.clientAmount },
        },
      });
    }

    if (resolution.winner === 'SPLIT') {
      // Split the escrow
      await this.prisma.escrowAccount.update({
        where: { id: escrow.id },
        data: { status: EscrowStatus.REFUNDED, refundedAt: new Date() },
      });

      // Release worker portion
      if (resolution.workerAmount > 0) {
        await this.prisma.transaction.create({
          data: {
            userId: job.selectedWorkerId!,
            jobId: job.id,
            type: TransactionType.ESCROW_RELEASE,
            amount: resolution.workerAmount,
            status: TransactionStatus.COMPLETED,
            provider: escrow.paymentProvider || PaymentProvider.MTN_MOBILE_MONEY,
            description: `Dispute split - worker portion for job: ${job.title}`,
            escrowAccountId: escrow.id,
            idempotencyKey: `dispute_split_worker_${disputeId}_${Date.now()}`,
            processedAt: new Date(),
          },
        });
      }

      // Refund client portion
      if (resolution.clientAmount > 0) {
        await this.prisma.transaction.create({
          data: {
            userId: job.clientId,
            jobId: job.id,
            type: TransactionType.ESCROW_REFUND,
            amount: resolution.clientAmount,
            status: TransactionStatus.REFUNDED,
            provider: escrow.paymentProvider || PaymentProvider.MTN_MOBILE_MONEY,
            description: `Dispute split - client portion for job: ${job.title}`,
            escrowAccountId: escrow.id,
            idempotencyKey: `dispute_split_client_${disputeId}_${Date.now()}`,
            processedAt: new Date(),
          },
        });
      }

      // Notify both parties
      await this.prisma.notification.create({
        data: {
          userId: job.selectedWorkerId!,
          type: 'DISPUTE_RESOLVED',
          title: 'Litige résolu (partagé)',
          message: `Le litige pour "${job.title}" a été partagé. Vous recevez ${resolution.workerAmount} FCFA`,
          data: { disputeId, jobId: job.id, amount: resolution.workerAmount },
        },
      });

      await this.prisma.notification.create({
        data: {
          userId: job.clientId,
          type: 'DISPUTE_RESOLVED',
          title: 'Litige résolu (partagé)',
          message: `Le litige pour "${job.title}" a été partagé. Vous êtes remboursé de ${resolution.clientAmount} FCFA`,
          data: { disputeId, jobId: job.id, amount: resolution.clientAmount },
        },
      });
    }

    // Update job status
    await this.prisma.job.update({
      where: { id: job.id },
      data: { status: JobStatus.COMPLETED },
    });

    // Create audit log
    await this.prisma.adminAuditLog.create({
      data: {
        adminId,
        action: 'RESOLVE_DISPUTE',
        entityType: 'Dispute',
        entityId: disputeId,
        newData: resolution,
      },
    });

    this.logger.log(`Dispute resolved: ${disputeId} by admin ${adminId} - Winner: ${resolution.winner}`);
    return resolvedDispute;
  }

  /**
   * Auto-resolve dispute after timeout (cron job)
   * Auto-refund rules: if no response from worker after X days, refund to client
   */
  async autoResolveStaleDisputes() {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 days

    const staleDisputes = await this.prisma.dispute.findMany({
      where: {
        status: { in: [DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW] },
        createdAt: { lt: cutoff },
      },
      include: { escrowAccount: true, job: { include: { client: true, selectedWorker: true } } },
    });

    let resolvedCount = 0;
    for (const dispute of staleDisputes) {
      try {
        // Auto-refund to client if worker hasn't responded
        await this.resolveDispute('system', dispute.id, {
          winner: 'CLIENT',
          workerAmount: 0,
          clientAmount: dispute.escrowAccount.amount,
          reasoning: 'Auto-resolved: No response from worker within 7 days',
        });
        resolvedCount++;
        this.logger.log(`Auto-resolved dispute: ${dispute.id}`);
      } catch (error) {
        this.logger.error(`Failed to auto-resolve dispute ${dispute.id}: ${error.message}`);
      }
    }

    return resolvedCount;
  }

  /**
   * Get dispute statistics (admin)
   */
  async getDisputeStats() {
    const [total, open, underReview, resolvedWorker, resolvedClient, resolvedSplit, closed] = await Promise.all([
      this.prisma.dispute.count(),
      this.prisma.dispute.count({ where: { status: DisputeStatus.OPEN } }),
      this.prisma.dispute.count({ where: { status: DisputeStatus.UNDER_REVIEW } }),
      this.prisma.dispute.count({ where: { status: DisputeStatus.RESOLVED_WORKER } }),
      this.prisma.dispute.count({ where: { status: DisputeStatus.RESOLVED_CLIENT } }),
      this.prisma.dispute.count({ where: { status: DisputeStatus.RESOLVED_SPLIT } }),
      this.prisma.dispute.count({ where: { status: DisputeStatus.CLOSED } }),
    ]);

    const byReason = await this.prisma.dispute.groupBy({
      by: ['reason'],
      _count: true,
    });

    return {
      total,
      open,
      underReview,
      resolvedWorker,
      resolvedClient,
      resolvedSplit,
      closed,
      byReason: byReason.reduce((acc, item) => ({ ...acc, [item.reason]: item._count }), {}),
    };
  }
}