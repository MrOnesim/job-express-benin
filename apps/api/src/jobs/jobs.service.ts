import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { CreateJobDto } from './dto/create-job.dto'
import { UpdateJobDto } from './dto/update-job.dto'
import { JobSearchDto } from './dto/job-search.dto'
import { JobStatus, JobType, UserRole, Prisma } from '@prisma/client'
import { v4 as uuidv4 } from 'uuid'

@Injectable()
export class JobsService {
  constructor(private prisma: PrismaService) {}

  async create(companyId: string, dto: CreateJobDto) {
    const company = await this.prisma.user.findUnique({
      where: { id: companyId },
    })

    if (!company || company.role !== UserRole.COMPANY) {
      throw new ForbiddenException('Only companies can create jobs')
    }

    if (company.status !== 'ACTIVE') {
      throw new ForbiddenException('Company account must be active')
    }

    const categoryIds = dto.categoryIds || []
    if (categoryIds.length > 0) {
      const categories = await this.prisma.category.findMany({
        where: { id: { in: categoryIds } },
      })
      if (categories.length !== categoryIds.length) {
        throw new BadRequestException('One or more categories not found')
      }
    }

    const skillIds = dto.skills || []
    let skills: any[] = []
    if (skillIds.length > 0) {
      skills = await this.prisma.skill.findMany({
        where: { id: { in: skillIds } },
      })
      if (skills.length !== skillIds.length) {
        throw new BadRequestException('One or more skills not found')
      }
    }

    const job = await this.prisma.job.create({
      data: {
        title: dto.title,
        description: dto.description,
        requirements: dto.requirements,
        benefits: dto.benefits,
        type: dto.type,
        experienceLevel: dto.experienceLevel,
        workMode: dto.workMode,
        location: dto.location,
        salary: dto.salary as any,
        skills: skills.length > 0 ? { connect: skills.map(s => ({ id: s.id })) } : undefined,
        categories: categoryIds.length > 0 ? { connect: categoryIds.map(id => ({ id })) } : undefined,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        openings: dto.openings || 1,
        isFeatured: dto.isFeatured || false,
        isUrgent: dto.isUrgent || false,
        companyId,
        status: JobStatus.DRAFT,
      },
      include: {
        company: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
            companyProfile: {
              select: { name: true, logo: true },
            },
          },
        },
        categories: true,
        skills: true,
      },
    })

    return job
  }

  async findAll(dto: JobSearchDto) {
    const {
      q,
      types,
      experienceLevels,
      workModes,
      categoryIds,
      skillIds,
      city,
      location,
      salaryMin,
      salaryMax,
      currency,
      companyId,
      status,
      isFeatured,
      isUrgent,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      page = 1,
      limit = 20,
    } = dto

    const where: Prisma.JobWhereInput = {}

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { company: { firstName: { contains: q, mode: 'insensitive' } } },
        { company: { lastName: { contains: q, mode: 'insensitive' } } },
      ]
    }

    if (types?.length) where.type = { in: types }
    if (experienceLevels?.length) where.experienceLevel = { in: experienceLevels }
    if (workModes?.length) where.workMode = { in: workModes }
    if (categoryIds?.length) where.categories = { some: { id: { in: categoryIds } } }
    if (skillIds?.length) where.skills = { some: { id: { in: skillIds } } }
    if (city) where.location = { path: ['city'], equals: city, mode: 'insensitive' }
    if (salaryMin !== undefined || salaryMax !== undefined) {
      where.salary = {}
      if (salaryMin !== undefined) (where.salary as any).min = { gte: salaryMin }
      if (salaryMax !== undefined) (where.salary as any).max = { lte: salaryMax }
    }
    if (currency) where.salary = { ...(where.salary as any), currency }
    if (companyId) where.companyId = companyId
    if (status) where.status = status
    if (isFeatured !== undefined) where.isFeatured = isFeatured
    if (isUrgent !== undefined) where.isUrgent = isUrgent

    if (location) {
      const [lat, lng, radius = '50'] = location.split(',')
      if (lat && lng) {
        where.location = {
          path: ['coordinates'],
          within: {
            center: { latitude: parseFloat(lat), longitude: parseFloat(lng) },
            radius: parseFloat(radius) * 1000,
          },
        } as any
      }
    }

    const [jobs, total] = await Promise.all([
      this.prisma.job.findMany({
        where,
        include: {
          company: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatar: true,
              companyProfile: { select: { name: true, logo: true, industry: true } },
            },
          },
          categories: true,
          skills: true,
          _count: { select: { applications: true, savedBy: true } },
        },
        orderBy: { [sortBy]: sortOrder.toLowerCase() },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.job.count({ where }),
    ])

    return {
      data: jobs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  async findOne(id: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: {
        company: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
            companyProfile: {
              select: { name: true, logo: true, industry: true, description: true, website: true, size: true },
            },
          },
        },
        categories: true,
        skills: true,
        _count: { select: { applications: true, savedBy: true } },
      },
    })

    if (!job) {
      throw new NotFoundException('Job not found')
    }

    await this.prisma.job.update({
      where: { id },
      data: { views: { increment: 1 } },
    })

    return job
  }

  async update(id: string, companyId: string, dto: UpdateJobDto) {
    const job = await this.prisma.job.findUnique({
      where: { id },
    })

    if (!job) {
      throw new NotFoundException('Job not found')
    }

    if (job.companyId !== companyId) {
      throw new ForbiddenException('You can only update your own jobs')
    }

    if (dto.categoryIds) {
      const categories = await this.prisma.category.findMany({
        where: { id: { in: dto.categoryIds } },
      })
      if (categories.length !== dto.categoryIds.length) {
        throw new BadRequestException('One or more categories not found')
      }
    }

    if (dto.skills) {
      const skills = await this.prisma.skill.findMany({
        where: { id: { in: dto.skills } },
      })
      if (skills.length !== dto.skills.length) {
        throw new BadRequestException('One or more skills not found')
      }
    }

    const updatedJob = await this.prisma.job.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        requirements: dto.requirements,
        benefits: dto.benefits,
        type: dto.type,
        experienceLevel: dto.experienceLevel,
        workMode: dto.workMode,
        location: dto.location,
        salary: dto.salary as any,
        skills: dto.skills ? { set: dto.skills.map(id => ({ id })) } : undefined,
        categories: dto.categoryIds ? { set: dto.categoryIds.map(id => ({ id })) } : undefined,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        openings: dto.openings,
        isFeatured: dto.isFeatured,
        isUrgent: dto.isUrgent,
        status: dto.status,
      },
      include: {
        company: {
          select: { id: true, firstName: true, lastName: true, avatar: true },
        },
        categories: true,
        skills: true,
      },
    })

    return updatedJob
  }

  async delete(id: string, companyId: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
    })

    if (!job) {
      throw new NotFoundException('Job not found')
    }

    if (job.companyId !== companyId) {
      throw new ForbiddenException('You can only delete your own jobs')
    }

    await this.prisma.job.delete({ where: { id } })
    return { message: 'Job deleted successfully' }
  }

  async publish(id: string, companyId: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
    })

    if (!job) {
      throw new NotFoundException('Job not found')
    }

    if (job.companyId !== companyId) {
      throw new ForbiddenException('You can only publish your own jobs')
    }

    if (job.status !== JobStatus.DRAFT && job.status !== JobStatus.REJECTED) {
      throw new BadRequestException('Job can only be published from draft or rejected status')
    }

    return this.prisma.job.update({
      where: { id },
      data: { status: JobStatus.PUBLISHED, publishedAt: new Date() },
    })
  }

  async unpublish(id: string, companyId: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
    })

    if (!job) {
      throw new NotFoundException('Job not found')
    }

    if (job.companyId !== companyId) {
      throw new ForbiddenException('You can only unpublish your own jobs')
    }

    return this.prisma.job.update({
      where: { id },
      data: { status: JobStatus.DRAFT },
    })
  }

  async getCompanyJobs(companyId: string, status?: JobStatus, page = 1, limit = 20) {
    const where: Prisma.JobWhereInput = { companyId }
    if (status) where.status = status

    const [jobs, total] = await Promise.all([
      this.prisma.job.findMany({
        where,
        include: {
          categories: true,
          skills: true,
          _count: { select: { applications: true, savedBy: true } },
        },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.job.count({ where }),
    ])

    return {
      data: jobs,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    }
  }

  async getFeaturedJobs(limit = 10) {
    return this.prisma.job.findMany({
      where: { status: JobStatus.PUBLISHED, isFeatured: true },
      include: {
        company: {
          select: { id: true, firstName: true, lastName: true, avatar: true, companyProfile: { select: { name: true, logo: true } } },
        },
        categories: true,
        skills: true,
      },
      orderBy: { createdAt: 'DESC' },
      take: limit,
    })
  }

  async getUrgentJobs(limit = 10) {
    return this.prisma.job.findMany({
      where: { status: JobStatus.PUBLISHED, isUrgent: true },
      include: {
        company: {
          select: { id: true, firstName: true, lastName: true, avatar: true, companyProfile: { select: { name: true, logo: true } } },
        },
        categories: true,
        skills: true,
      },
      orderBy: { createdAt: 'DESC' },
      take: limit,
    })
  }

  async getRelatedJobs(jobId: string, limit = 5) {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      select: { categoryIds: true, skillIds: true, companyId: true, id: true },
    })

    if (!job) {
      throw new NotFoundException('Job not found')
    }

    return this.prisma.job.findMany({
      where: {
        id: { not: jobId },
        status: JobStatus.PUBLISHED,
        OR: [
          { categories: { some: { id: { in: job.categoryIds } } } },
          { skills: { some: { id: { in: job.skillIds } } } },
        ],
      },
      include: {
        company: {
          select: { id: true, firstName: true, lastName: true, avatar: true, companyProfile: { select: { name: true, logo: true } } },
        },
        categories: true,
        skills: true,
      },
      take: limit,
    })
  }

  async getStats(companyId?: string) {
    const where: Prisma.JobWhereInput = {}
    if (companyId) where.companyId = companyId

    const [total, published, draft, closed, expired, byType, byExperienceLevel, byWorkMode] = await Promise.all([
      this.prisma.job.count({ where }),
      this.prisma.job.count({ where: { ...where, status: JobStatus.PUBLISHED } }),
      this.prisma.job.count({ where: { ...where, status: JobStatus.DRAFT } }),
      this.prisma.job.count({ where: { ...where, status: JobStatus.CLOSED } }),
      this.prisma.job.count({ where: { ...where, status: JobStatus.EXPIRED } }),
      this.prisma.job.groupBy({ by: ['type'], where, _count: true }),
      this.prisma.job.groupBy({ by: ['experienceLevel'], where, _count: true }),
      this.prisma.job.groupBy({ by: ['workMode'], where, _count: true }),
    ])

    return {
      total,
      published,
      draft,
      closed,
      expired,
      byType: byType.reduce((acc, item) => ({ ...acc, [item.type]: item._count }), {}),
      byExperienceLevel: byExperienceLevel.reduce((acc, item) => ({ ...acc, [item.experienceLevel]: item._count }), {}),
      byWorkMode: byWorkMode.reduce((acc, item) => ({ ...acc, [item.workMode]: item._count }), {}),
    }
  }
}