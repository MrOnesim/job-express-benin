import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { CreateTransactionDto } from './dto/create-transaction.dto'
import { TransactionStatus, TransactionType, PaymentProvider, UserRole, Prisma } from '@prisma/client'
import { v4 as uuidv4 } from 'uuid'

@Injectable()
export class TransactionsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateTransactionDto) {
    const reference = `TXN-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`

    if (dto.jobId) {
      const job = await this.prisma.job.findUnique({
        where: { id: dto.jobId },
        select: { companyId: true, status: true },
      })
      if (!job) throw new NotFoundException('Job not found')
      if (job.companyId !== userId) throw new ForbiddenException('Not your job')
    }

    if (dto.applicationId) {
      const application = await this.prisma.application.findUnique({
        where: { id: dto.applicationId },
        include: { job: { select: { companyId: true } } },
      })
      if (!application) throw new NotFoundException('Application not found')
      if (application.job.companyId !== userId) throw new ForbiddenException('Not your application')
    }

    const transaction = await this.prisma.transaction.create({
      data: {
        userId,
        type: dto.type,
        amount: dto.amount,
        currency: dto.currency,
        provider: dto.provider,
        reference,
        jobId: dto.jobId,
        applicationId: dto.applicationId,
        description: dto.description,
        status: TransactionStatus.PENDING,
        metadata: {
          successUrl: dto.successUrl,
          cancelUrl: dto.cancelUrl,
        },
      },
    })

    const paymentUrl = await this.initiatePayment(transaction)

    return { transaction, paymentUrl }
  }

  private async initiatePayment(transaction: any): Promise<string> {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000'

    switch (transaction.provider) {
      case PaymentProvider.FLUTTERWAVE:
        return `${baseUrl}/payments/flutterwave/checkout?reference=${transaction.reference}`
      case PaymentProvider.STRIPE:
        return `${baseUrl}/payments/stripe/checkout?reference=${transaction.reference}`
      case PaymentProvider.PAYPAL:
        return `${baseUrl}/payments/paypal/checkout?reference=${transaction.reference}`
      case PaymentProvider.MOBILE_MONEY:
        return `${baseUrl}/payments/mobile-money/checkout?reference=${transaction.reference}`
      case PaymentProvider.BANK_TRANSFER:
        return `${baseUrl}/payments/bank-transfer?reference=${transaction.reference}`
      default:
        return `${baseUrl}/payments/manual?reference=${transaction.reference}`
    }
  }

  async findAll(userId: string, status?: TransactionStatus, page = 1, limit = 20) {
    const where: Prisma.TransactionWhereInput = { userId }
    if (status) where.status = status

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        include: {
          job: { select: { id: true, title: true } },
          application: { select: { id: true, job: { select: { title: true } } } },
        },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ])

    return { data: transactions, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findOne(id: string, userId: string, userRole: UserRole) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id },
      include: {
        job: { select: { id: true, title: true, companyId: true } },
        application: { select: { id: true, job: { select: { title: true, companyId: true } } } },
      },
    })

    if (!transaction) {
      throw new NotFoundException('Transaction not found')
    }

    const isOwner = transaction.userId === userId
    const isAdmin = userRole === UserRole.ADMIN
    const isCompany = transaction.job?.companyId === userId || transaction.application?.job.companyId === userId

    if (!isOwner && !isAdmin && !isCompany) {
      throw new ForbiddenException('Access denied')
    }

    return transaction
  }

  async findByReference(reference: string) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { reference },
      include: {
        job: { select: { id: true, title: true, companyId: true } },
        application: { select: { id: true, job: { select: { title: true, companyId: true } } } },
      },
    })

    if (!transaction) {
      throw new NotFoundException('Transaction not found')
    }

    return transaction
  }

  async handleWebhook(provider: PaymentProvider, payload: any) {
    let reference: string
    let status: TransactionStatus
    let providerRef: string
    let metadata: any = {}

    switch (provider) {
      case PaymentProvider.FLUTTERWAVE:
        reference = payload.tx_ref
        status = payload.status === 'successful' ? TransactionStatus.COMPLETED : TransactionStatus.FAILED
        providerRef = payload.flw_ref
        metadata = { flutterwave: payload }
        break
      case PaymentProvider.STRIPE:
        reference = payload.data.object.metadata?.reference
        status = payload.data.object.payment_status === 'paid' ? TransactionStatus.COMPLETED : TransactionStatus.FAILED
        providerRef = payload.data.object.id
        metadata = { stripe: payload }
        break
      case PaymentProvider.PAYPAL:
        reference = payload.resource.custom_id
        status = payload.resource.status === 'COMPLETED' ? TransactionStatus.COMPLETED : TransactionStatus.FAILED
        providerRef = payload.resource.id
        metadata = { paypal: payload }
        break
      default:
        throw new BadRequestException('Unsupported provider')
    }

    const transaction = await this.prisma.transaction.findUnique({
      where: { reference },
      include: { job: true, application: true },
    })

    if (!transaction) {
      throw new NotFoundException('Transaction not found')
    }

    if (transaction.status === TransactionStatus.COMPLETED) {
      return { message: 'Transaction already processed' }
    }

    const updated = await this.prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        status,
        providerReference: providerRef,
        metadata: { ...transaction.metadata, ...metadata, webhookReceivedAt: new Date() },
        completedAt: status === TransactionStatus.COMPLETED ? new Date() : null,
      },
    })

    if (status === TransactionStatus.COMPLETED) {
      await this.handleSuccessfulPayment(updated)
    }

    return updated
  }

  private async handleSuccessfulPayment(transaction: any) {
    if (transaction.type === TransactionType.JOB_POSTING && transaction.jobId) {
      await this.prisma.job.update({
        where: { id: transaction.jobId },
        data: { status: 'PUBLISHED', publishedAt: new Date() },
      })
    }

    if (transaction.type === TransactionType.FEATURED_JOB && transaction.jobId) {
      await this.prisma.job.update({
        where: { id: transaction.jobId },
        data: { isFeatured: true, featuredUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
      })
    }

    if (transaction.type === TransactionType.URGENT_JOB && transaction.jobId) {
      await this.prisma.job.update({
        where: { id: transaction.jobId },
        data: { isUrgent: true, urgentUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      })
    }

    if (transaction.type === TransactionType.APPLICATION_FEE && transaction.applicationId) {
      await this.prisma.application.update({
        where: { id: transaction.applicationId },
        data: { status: 'REVIEWING' },
      })
    }

    await this.prisma.notification.create({
      data: {
        userId: transaction.userId,
        type: 'PAYMENT_SUCCESS',
        title: 'Payment Successful',
        message: `Your payment of ${transaction.amount} ${transaction.currency} has been confirmed`,
        data: { transactionId: transaction.id, reference: transaction.reference },
      },
    })
  }

  async refund(id: string, userId: string, reason: string) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id },
    })

    if (!transaction) {
      throw new NotFoundException('Transaction not found')
    }

    if (transaction.userId !== userId) {
      throw new ForbiddenException('Not your transaction')
    }

    if (transaction.status !== TransactionStatus.COMPLETED) {
      throw new BadRequestException('Can only refund completed transactions')
    }

    if (transaction.type === TransactionType.WALLET_TOPUP) {
      throw new BadRequestException('Wallet topups cannot be refunded')
    }

    const refundRef = `REF-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`

    const refund = await this.prisma.transaction.create({
      data: {
        userId,
        type: TransactionType.REFUND,
        amount: transaction.amount,
        currency: transaction.currency,
        provider: transaction.provider,
        reference: refundRef,
        status: TransactionStatus.PENDING,
        description: `Refund for ${transaction.reference}: ${reason}`,
        metadata: { originalTransactionId: transaction.id, reason },
      },
    })

    await this.prisma.transaction.update({
      where: { id: transaction.id },
      data: { status: TransactionStatus.REFUNDED, metadata: { ...transaction.metadata, refundId: refund.id } },
    })

    return refund
  }

  async getStats(userId: string, userRole: UserRole) {
    const where: Prisma.TransactionWhereInput = {}
    if (userRole === UserRole.CANDIDATE || userRole === UserRole.COMPANY) {
      where.userId = userId
    }

    const [total, completed, pending, failed, refunded, byType, totalAmount] = await Promise.all([
      this.prisma.transaction.count({ where }),
      this.prisma.transaction.count({ where: { ...where, status: TransactionStatus.COMPLETED } }),
      this.prisma.transaction.count({ where: { ...where, status: TransactionStatus.PENDING } }),
      this.prisma.transaction.count({ where: { ...where, status: TransactionStatus.FAILED } }),
      this.prisma.transaction.count({ where: { ...where, status: TransactionStatus.REFUNDED } }),
      this.prisma.transaction.groupBy({ by: ['type'], where, _count: true, _sum: { amount: true } }),
      this.prisma.transaction.aggregate({ where: { ...where, status: TransactionStatus.COMPLETED }, _sum: { amount: true } }),
    ])

    return {
      total,
      completed,
      pending,
      failed,
      refunded,
      totalAmount: totalAmount._sum.amount || 0,
      byType: byType.reduce((acc, item) => ({ ...acc, [item.type]: { count: item._count, amount: item._sum.amount || 0 } }), {}),
    }
  }
}