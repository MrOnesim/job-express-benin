/**
 * Job Express Bénin - Jobs Service
 * Job posting, search, and management with PostGIS geolocation
 */

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, JobStatus, JobCategory, UserRole, VerificationLevel } from '@prisma/client';
import { ERROR_CODES, calculateDistance } from '@job-express/shared';
import { JobFilters } from '@job-express/shared';

interface JobSearchParams {
  category?: JobCategory;
  subcategory?: string;
  minBudget?: number;
  maxBudget?: number;
  budgetType?: 'FIXED' | 'HOURLY' | 'DAILY' | 'NEGOTIABLE';
  latitude?: number;
  longitude?: number;
  radius?: number;
  status?: JobStatus;
  isUrgent?: boolean;
  search?: string;
  sortBy?: 'createdAt' | 'budget' | 'distance' | 'urgent';
  sortOrder?: 'asc' | 'desc';
  page: number;
  limit: number;
  userId?: string;
  userRole?: UserRole;
}

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(private prisma: PrismaService) {}

  async create(clientId: string, data: {
    category: JobCategory;
    subcategory?: string;
    title: string;
    description: string;
    requirements?: string;
    location: any; // Address object
    budget: number;
    budgetType: 'FIXED' | 'HOURLY' | 'DAILY' | 'NEGOTIABLE';
    estimatedDuration?: number;
    startDate?: Date;
    endDate?: Date;
    isUrgent?: boolean;
    images?: string[];
    requiredSkills?: string[];
    minVerificationLevel?: VerificationLevel;
    maxApplications?: number;
  }) {
    // Create location point for PostGIS
    const locationPoint = {
      type: 'Point',
      coordinates: [data.location.coordinates.coordinates[0], data.location.coordinates.coordinates[1]],
    };

    const job = await this.prisma.job.create({
      data: {
        clientId,
        category: data.category,
        subcategory: data.subcategory,
        title: data.title,
        description: data.description,
        requirements: data.requirements,
        location: data.location,
        latitude: locationPoint.coordinates[1],
        longitude: locationPoint.coordinates[0],
        locationPoint: locationPoint as any,
        budget: data.budget,
        budgetType: data.budgetType,
        estimatedDuration: data.estimatedDuration,
        startDate: data.startDate,
        endDate: data.endDate,
        isUrgent: data.isUrgent || false,
        images: data.images || [],
        requiredSkills: data.requiredSkills || [],
        minVerificationLevel: data.minVerificationLevel || VerificationLevel.PHONE_VERIFIED,
        maxApplications: data.maxApplications,
        status: JobStatus.PUBLISHED,
      },
      include: {
        client: {
          select: { id: true, firstName: true, lastName: true, profilePhotoUrl: true },
        },
        categoryEntity: true,
      },
    });

    // Increment client's posted jobs count
    await this.prisma.clientProfile.update({
      where: { userId: clientId },
      data: { postedJobsCount: { increment: 1 } },
    });

    this.logger.log(`Job created: ${job.id} by client ${clientId}`);
    return job;
  }

  async findById(id: string, userId?: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: {
        client: {
          select: { id: true, firstName: true, lastName: true, profilePhotoUrl: true, phoneNumber: true },
        },
        selectedWorker: {
          select: { id: true, firstName: true, lastName: true, profilePhotoUrl: true },
        },
        categoryEntity: true,
        applications: {
          where: userId ? { workerId: userId } : undefined,
          include: {
            worker: {
              select: { id: true, firstName: true, lastName: true, profilePhotoUrl: true },
            },
          },
        },
        escrowAccount: true,
        rating: true,
        dispute: true,
      },
    });

    if (!job) {
      throw new NotFoundException({
        errorCode: ERROR_CODES.JOB_NOT_FOUND,
        message: 'Job not found',
      });
    }

    // Increment view count
    await this.prisma.job.update({
      where: { id },
      data: { viewsCount: { increment: 1 } },
    });

    return job;
  }

  async search(params: JobSearchParams) {
    const {
      category,
      subcategory,
      minBudget,
      maxBudget,
      budgetType,
      latitude,
      longitude,
      radius = 50,
      status = JobStatus.PUBLISHED,
      isUrgent,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page,
      limit,
      userId,
      userRole,
    } = params;

    const where: Prisma.JobWhereInput = {
      status,
      ...(category && { category }),
      ...(subcategory && { subcategory }),
      ...(minBudget && { budget: { gte: minBudget } }),
      ...(maxBudget && { budget: { lte: maxBudget } }),
      ...(budgetType && { budgetType }),
      ...(isUrgent !== undefined && { isUrgent }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { requiredSkills: { hasSome: [search] } },
        ],
      }),
    };

    // If worker, filter by verification level and distance
    if (userRole === UserRole.WORKER && userId) {
      const worker = await this.prisma.workerProfile.findUnique({
        where: { userId },
        select: { verificationLevel: true, currentLocation: true, availabilityRadius: true },
      });

      if (worker) {
        where.minVerificationLevel = { lte: worker.verificationLevel };

        // If worker has location, filter by their availability radius
        if (worker.currentLocation && !latitude) {
          // Use worker's location and radius
          // This would use PostGIS ST_DWithin in raw query
        }
      }
    }

    // Geolocation filter
    if (latitude && longitude) {
      const searchRadius = radius || 50; // km
      // Use raw query for PostGIS distance filtering
      return this.searchWithGeo(where, latitude, longitude, searchRadius, sortBy, sortOrder, page, limit);
    }

    // Regular search
    const orderBy = this.buildOrderBy(sortBy, sortOrder);
    const [jobs, total] = await Promise.all([
      this.prisma.job.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          client: { select: { id: true, firstName: true, lastName: true, profilePhotoUrl: true } },
          categoryEntity: true,
          _count: { select: { applications: true } },
        },
      }),
      this.prisma.job.count({ where }),
    ]);

    return {
      data: jobs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };
  }

  private async searchWithGeo(
    where: Prisma.JobWhereInput,
    latitude: number,
    longitude: number,
    radiusKm: number,
    sortBy: string,
    sortOrder: 'asc' | 'desc',
    page: number,
    limit: number
  ) {
    // Use raw query for PostGIS ST_DWithin
    const query = Prisma.sql`
      SELECT j.*,
        ST_Distance(j.location_point, ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography) / 1000 as distance_km
      FROM "jobs" j
      WHERE j.status = ${where.status}
        ${Object.keys(where).length > 1 ? Prisma.sql`AND ${Prisma.raw(this.buildWhereClause(where))}` : Prisma.empty}
        AND ST_DWithin(
          j.location_point,
          ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
          ${radiusKm * 1000}
        )
      ORDER BY ${sortBy === 'distance' ? Prisma.sql`distance_km ${Prisma.raw(sortOrder)}` : Prisma.sql`j.${Prisma.raw(sortBy)} ${Prisma.raw(sortOrder)}`}
      LIMIT ${limit} OFFSET ${(page - 1) * limit}
    `;

    const countQuery = Prisma.sql`
      SELECT COUNT(*) FROM "jobs" j
      WHERE j.status = ${where.status}
        ${Object.keys(where).length > 1 ? Prisma.sql`AND ${Prisma.raw(this.buildWhereClause(where))}` : Prisma.empty}
        AND ST_DWithin(
          j.location_point,
          ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
          ${radiusKm * 1000}
        )
    `;

    const [jobs, countResult] = await Promise.all([
      this.prisma.$queryRaw(query),
      this.prisma.$queryRaw(countQuery),
    ]);

    const total = Number((countResult as any)[0]?.count || 0);

    return {
      data: jobs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };
  }

  private buildWhereClause(where: Prisma.JobWhereInput): string {
    const conditions: string[] = [];
    // Simplified - in production, build proper SQL
    return conditions.join(' AND ');
  }

  private buildOrderBy(sortBy: string, sortOrder: 'asc' | 'desc'): Prisma.JobOrderByWithRelationInput {
    switch (sortBy) {
      case 'budget':
        return { budget: sortOrder };
      case 'urgent':
        return [{ isUrgent: 'desc' }, { createdAt: sortOrder }];
      case 'createdAt':
      default:
        return { createdAt: sortOrder };
    }
  }

  async update(clientId: string, jobId: string, data: Partial<{
    title: string;
    description: string;
    requirements: string;
    budget: number;
    budgetType: 'FIXED' | 'HOURLY' | 'DAILY' | 'NEGOTIABLE';
    estimatedDuration: number;
    startDate: Date;
    endDate: Date;
    isUrgent: boolean;
    images: string[];
    requiredSkills: string[];
    maxApplications: number;
  }>) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } });

    if (!job) {
      throw new NotFoundException({ errorCode: ERROR_CODES.JOB_NOT_FOUND, message: 'Job not found' });
    }

    if (job.clientId !== clientId) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Not authorized' });
    }

    if (job.status !== JobStatus.DRAFT && job.status !== JobStatus.PUBLISHED) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'Cannot update job in current state' });
    }

    return this.prisma.job.update({
      where: { id: jobId },
      data,
      include: { categoryEntity: true },
    });
  }

  async cancel(clientId: string, jobId: string, reason: string) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } });

    if (!job) {
      throw new NotFoundException({ errorCode: ERROR_CODES.JOB_NOT_FOUND, message: 'Job not found' });
    }

    if (job.clientId !== clientId) {
      throw new ForbiddenException({ errorCode: ERROR_CODES.FORBIDDEN, message: 'Not authorized' });
    }

    if (job.status === JobStatus.COMPLETED || job.status === JobStatus.CANCELLED) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'Job already completed or cancelled' });
    }

    // If job has selected worker and is in progress, handle escrow refund
    if (job.selectedWorkerId && job.status === JobStatus.IN_PROGRESS) {
      // This would trigger escrow refund logic
    }

    return this.prisma.job.update({
      where: { id: jobId },
      data: {
        status: JobStatus.CANCELLED,
        cancelledAt: new Date(),
        cancellationReason: reason,
      },
    });
  }

  async startJob(clientId: string, jobId: string) {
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

    if (job.status !== JobStatus.PUBLISHED && job.status !== JobStatus.IN_PROGRESS) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'Job cannot be started' });
    }

    if (!job.selectedWorkerId) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'No worker selected' });
    }

    if (!job.escrowAccount || job.escrowAccount.status !== 'HELD') {
      throw new BadRequestException({ errorCode: ERROR_CODES.ESCROW_NOT_FUNDED, message: 'Job not funded' });
    }

    return this.prisma.job.update({
      where: { id: jobId },
      data: {
        status: JobStatus.IN_PROGRESS,
        startedAt: new Date(),
      },
    });
  }

  async completeJob(clientId: string, jobId: string) {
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

    if (job.status !== JobStatus.IN_PROGRESS) {
      throw new BadRequestException({ errorCode: ERROR_CODES.INVALID_STATE_TRANSITION, message: 'Job not in progress' });
    }

    return this.prisma.job.update({
      where: { id: jobId },
      data: {
        status: JobStatus.COMPLETED,
        completedAt: new Date(),
      },
    });
  }

  async getMyJobs(userId: string, userRole: UserRole, status?: JobStatus, page = 1, limit = 20) {
    const where: Prisma.JobWhereInput = {};

    if (userRole === UserRole.CLIENT) {
      where.clientId = userId;
    } else if (userRole === UserRole.WORKER) {
      where.applications = { some: { workerId: userId } };
    }

    if (status) where.status = status;

    const [jobs, total] = await Promise.all([
      this.prisma.job.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          client: { select: { id: true, firstName: true, lastName: true, profilePhotoUrl: true } },
          selectedWorker: { select: { id: true, firstName: true, lastName: true, profilePhotoUrl: true } },
          categoryEntity: true,
          escrowAccount: true,
          _count: { select: { applications: true } },
        },
      }),
      this.prisma.job.count({ where }),
    ]);

    return {
      data: jobs,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page < Math.ceil(total / limit), hasPrev: page > 1 },
    };
  }
}