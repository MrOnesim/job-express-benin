import { Injectable, NotFoundException, BadRequestException, ForbiddenException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { CreateRatingDto } from './dto/create-rating.dto'
import { RatingType, UserRole, Prisma } from '@prisma/client'

@Injectable()
export class RatingsService {
  constructor(private prisma: PrismaService) {}

  async create(raterId: string, dto: CreateRatingDto) {
    const target = await this.prisma.user.findUnique({
      where: { id: dto.targetId },
      select: { id: true, role: true },
    })

    if (!target) {
      throw new NotFoundException('Target user not found')
    }

    if (raterId === dto.targetId) {
      throw new BadRequestException('Cannot rate yourself')
    }

    if (dto.type === RatingType.COMPANY && target.role !== UserRole.COMPANY) {
      throw new BadRequestException('Target must be a company for company ratings')
    }

    if (dto.type === RatingType.CANDIDATE && target.role !== UserRole.CANDIDATE) {
      throw new BadRequestException('Target must be a candidate for candidate ratings')
    }

    if (dto.applicationId) {
      const application = await this.prisma.application.findUnique({
        where: { id: dto.applicationId },
        select: { candidateId: true, job: { select: { companyId: true } }, status: true },
      })

      if (!application) {
        throw new NotFoundException('Application not found')
      }

      const isCandidate = application.candidateId === raterId
      const isCompany = application.job.companyId === raterId

      if (!isCandidate && !isCompany) {
        throw new ForbiddenException('You can only rate applications you participated in')
      }

      if (application.status !== 'HIRED' && application.status !== 'COMPLETED') {
        throw new BadRequestException('Can only rate after application is completed')
      }

      const existingRating = await this.prisma.rating.findFirst({
        where: { applicationId: dto.applicationId, raterId, type: dto.type },
      })

      if (existingRating) {
        throw new ConflictException('You have already rated this application')
      }
    }

    if (dto.jobId) {
      const job = await this.prisma.job.findUnique({
        where: { id: dto.jobId },
        select: { companyId: true, applications: { where: { candidateId: raterId } } },
      })

      if (!job) {
        throw new NotFoundException('Job not found')
      }

      if (job.companyId !== raterId && job.applications.length === 0) {
        throw new ForbiddenException('You can only rate jobs you posted or applied to')
      }
    }

    const rating = await this.prisma.rating.create({
      data: {
        raterId,
        targetId: dto.targetId,
        type: dto.type,
        score: dto.score,
        comment: dto.comment,
        applicationId: dto.applicationId,
        jobId: dto.jobId,
      },
      include: {
        rater: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        target: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
    })

    await this.updateAverageRating(dto.targetId)

    await this.prisma.notification.create({
      data: {
        userId: dto.targetId,
        type: 'NEW_RATING',
        title: 'New Rating Received',
        message: `You received a ${dto.score}-star rating`,
        data: { ratingId: rating.id, score: dto.score, type: dto.type },
      },
    })

    return rating
  }

  async findAll(targetId: string, type?: RatingType, page = 1, limit = 20) {
    const where: Prisma.RatingWhereInput = { targetId }
    if (type) where.type = type

    const [ratings, total] = await Promise.all([
      this.prisma.rating.findMany({
        where,
        include: {
          rater: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.rating.count({ where }),
    ])

    return { data: ratings, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findOne(id: string) {
    const rating = await this.prisma.rating.findUnique({
      where: { id },
      include: {
        rater: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        target: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        application: { select: { id: true, job: { select: { title: true } } } },
        job: { select: { id: true, title: true } },
      },
    })

    if (!rating) {
      throw new NotFoundException('Rating not found')
    }

    return rating
  }

  async getStats(targetId: string) {
    const [total, average, breakdown] = await Promise.all([
      this.prisma.rating.count({ where: { targetId } }),
      this.prisma.rating.aggregate({
        where: { targetId },
        _avg: { score: true },
      }),
      this.prisma.rating.groupBy({
        by: ['score'],
        where: { targetId },
        _count: true,
      }),
    ])

    const scoreBreakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    for (const item of breakdown) {
      scoreBreakdown[item.score as keyof typeof scoreBreakdown] = item._count
    }

    return {
      total,
      average: average._avg.score || 0,
      breakdown: scoreBreakdown,
    }
  }

  private async updateAverageRating(userId: string) {
    const average = await this.prisma.rating.aggregate({
      where: { targetId: userId },
      _avg: { score: true },
      _count: true,
    })

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        averageRating: average._avg.score || 0,
        totalRatings: average._count,
      },
    })
  }
}