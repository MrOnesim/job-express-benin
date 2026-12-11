import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { CreateApplicationDto } from './dto/create-application.dto'
import { UpdateApplicationStatusDto, ScheduleInterviewDto } from './dto/update-application.dto'
import { ApplicationStatus, UserRole, Prisma } from '@prisma/client'

@Injectable()
export class ApplicationsService {
  constructor(private prisma: PrismaService) {}

  async create(candidateId: string, dto: CreateApplicationDto) {
    const job = await this.prisma.job.findUnique({
      where: { id: dto.jobId },
      include: { company: true },
    })

    if (!job) {
      throw new NotFoundException('Job not found')
    }

    if (job.status !== 'PUBLISHED') {
      throw new BadRequestException('Job is not accepting applications')
    }

    if (job.expiresAt && job.expiresAt < new Date()) {
      throw new BadRequestException('Job application period has expired')
    }

    const existingApplication = await this.prisma.application.findUnique({
      where: {
        candidateId_jobId: { candidateId, jobId: dto.jobId },
      },
    })

    if (existingApplication) {
      throw new ConflictException('You have already applied to this job')
    }

    const application = await this.prisma.application.create({
      data: {
        candidateId,
        jobId: dto.jobId,
        coverLetter: dto.coverLetter,
        expectedSalary: dto.expectedSalary,
        attachments: dto.attachments as any,
        status: ApplicationStatus.PENDING,
      },
      include: {
        job: {
          include: {
            company: {
              select: { id: true, firstName: true, lastName: true, avatar: true, companyProfile: { select: { name: true, logo: true } } },
            },
            categories: true,
          },
        },
        candidate: {
          select: { id: true, firstName: true, lastName: true, avatar: true, email: true, phone: true },
        },
      },
    })

    await this.prisma.notification.create({
      data: {
        userId: job.companyId,
        type: 'NEW_APPLICATION',
        title: 'New Application',
        message: `${application.candidate.firstName} ${application.candidate.lastName} applied to "${job.title}"`,
        data: { applicationId: application.id, jobId: job.id },
      },
    })

    return application
  }

  async findAll(candidateId: string, status?: ApplicationStatus, page = 1, limit = 20) {
    const where: Prisma.ApplicationWhereInput = { candidateId }
    if (status) where.status = status

    const [applications, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        include: {
          job: {
            include: {
              company: {
                select: { id: true, firstName: true, lastName: true, avatar: true, companyProfile: { select: { name: true, logo: true } } },
              },
              categories: true,
            },
          },
        },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.application.count({ where }),
    ])

    return { data: applications, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findCompanyApplications(companyId: string, jobId?: string, status?: ApplicationStatus, page = 1, limit = 20) {
    const where: Prisma.ApplicationWhereInput = {
      job: { companyId },
    }
    if (jobId) where.jobId = jobId
    if (status) where.status = status

    const [applications, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        include: {
          candidate: {
            select: { id: true, firstName: true, lastName: true, avatar: true, email: true, phone: true, location: true },
          },
          job: {
            select: { id: true, title: true, type: true, location: true },
          },
        },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.application.count({ where }),
    ])

    return { data: applications, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findOne(id: string, userId: string, userRole: UserRole) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: {
        candidate: {
          select: { id: true, firstName: true, lastName: true, avatar: true, email: true, phone: true, location: true, bio: true },
        },
        job: {
          include: {
            company: {
              select: { id: true, firstName: true, lastName: true, avatar: true, companyProfile: { select: { name: true, logo: true } } },
            },
            categories: true,
            skills: true,
          },
        },
      },
    })

    if (!application) {
      throw new NotFoundException('Application not found')
    }

    const isCandidate = application.candidateId === userId
    const isCompany = application.job.companyId === userId
    const isAdmin = userRole === UserRole.ADMIN

    if (!isCandidate && !isCompany && !isAdmin) {
      throw new ForbiddenException('You can only view your own applications')
    }

    return application
  }

  async updateStatus(id: string, companyId: string, dto: UpdateApplicationStatusDto) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: { job: true, candidate: true },
    })

    if (!application) {
      throw new NotFoundException('Application not found')
    }

    if (application.job.companyId !== companyId) {
      throw new ForbiddenException('You can only update applications for your own jobs')
    }

    const validTransitions: Record<ApplicationStatus, ApplicationStatus[]> = {
      PENDING: ['REVIEWING', 'REJECTED'],
      REVIEWING: ['INTERVIEWING', 'REJECTED'],
      INTERVIEWING: ['OFFERED', 'REJECTED'],
      OFFERED: ['HIRED', 'REJECTED'],
      HIRED: [],
      REJECTED: [],
      WITHDRAWN: [],
    }

    if (!validTransitions[application.status].includes(dto.status)) {
      throw new BadRequestException(`Cannot transition from ${application.status} to ${dto.status}`)
    }

    const updated = await this.prisma.application.update({
      where: { id },
      data: {
        status: dto.status,
        feedback: dto.feedback,
        reviewedAt: ['REVIEWING', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED'].includes(dto.status) ? new Date() : null,
      },
      include: {
        candidate: { select: { id: true, firstName: true, lastName: true, email: true } },
        job: { select: { id: true, title: true, companyId: true } },
      },
    })

    const statusMessages: Record<ApplicationStatus, string> = {
      PENDING: 'is pending review',
      REVIEWING: 'is under review',
      INTERVIEWING: 'has been selected for an interview',
      OFFERED: 'has received an offer',
      HIRED: 'has been hired',
      REJECTED: 'was not selected',
      WITHDRAWN: 'has been withdrawn',
    }

    await this.prisma.notification.create({
      data: {
        userId: application.candidateId,
        type: 'APPLICATION_STATUS',
        title: 'Application Update',
        message: `Your application for "${application.job.title}" ${statusMessages[dto.status]}`,
        data: { applicationId: id, jobId: application.jobId, status: dto.status },
      },
    })

    return updated
  }

  async scheduleInterview(id: string, companyId: string, dto: ScheduleInterviewDto) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: { job: true, candidate: true },
    })

    if (!application) {
      throw new NotFoundException('Application not found')
    }

    if (application.job.companyId !== companyId) {
      throw new ForbiddenException('You can only schedule interviews for your own jobs')
    }

    if (application.status !== ApplicationStatus.INTERVIEWING) {
      throw new BadRequestException('Application must be in INTERVIEWING status')
    }

    const updated = await this.prisma.application.update({
      where: { id },
      data: {
        interviewScheduledAt: new Date(dto.scheduledAt),
        interviewLocation: dto.location,
        interviewMeetingUrl: dto.meetingUrl,
        interviewNotes: dto.notes,
      },
    })

    await this.prisma.notification.create({
      data: {
        userId: application.candidateId,
        type: 'INTERVIEW_SCHEDULED',
        title: 'Interview Scheduled',
        message: `Interview scheduled for "${application.job.title}" on ${new Date(dto.scheduledAt).toLocaleString()}`,
        data: { applicationId: id, jobId: application.jobId, scheduledAt: dto.scheduledAt },
      },
    })

    return updated
  }

  async withdraw(id: string, candidateId: string) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: { job: true },
    })

    if (!application) {
      throw new NotFoundException('Application not found')
    }

    if (application.candidateId !== candidateId) {
      throw new ForbiddenException('You can only withdraw your own applications')
    }

    if (['HIRED', 'REJECTED', 'WITHDRAWN'].includes(application.status)) {
      throw new BadRequestException('Cannot withdraw application in current status')
    }

    return this.prisma.application.update({
      where: { id },
      data: { status: ApplicationStatus.WITHDRAWN },
    })
  }

  async getStats(candidateId?: string, companyId?: string) {
    if (candidateId) {
      const [pending, reviewing, interviewing, offered, hired, rejected, withdrawn] = await Promise.all([
        this.prisma.application.count({ where: { candidateId, status: ApplicationStatus.PENDING } }),
        this.prisma.application.count({ where: { candidateId, status: ApplicationStatus.REVIEWING } }),
        this.prisma.application.count({ where: { candidateId, status: ApplicationStatus.INTERVIEWING } }),
        this.prisma.application.count({ where: { candidateId, status: ApplicationStatus.OFFERED } }),
        this.prisma.application.count({ where: { candidateId, status: ApplicationStatus.HIRED } }),
        this.prisma.application.count({ where: { candidateId, status: ApplicationStatus.REJECTED } }),
        this.prisma.application.count({ where: { candidateId, status: ApplicationStatus.WITHDRAWN } }),
      ])

      return { pending, reviewing, interviewing, offered, hired, rejected, withdrawn, total: pending + reviewing + interviewing + offered + hired + rejected + withdrawn }
    }

    if (companyId) {
      const [pending, reviewing, interviewing, offered, hired, rejected] = await Promise.all([
        this.prisma.application.count({ where: { job: { companyId }, status: ApplicationStatus.PENDING } }),
        this.prisma.application.count({ where: { job: { companyId }, status: ApplicationStatus.REVIEWING } }),
        this.prisma.application.count({ where: { job: { companyId }, status: ApplicationStatus.INTERVIEWING } }),
        this.prisma.application.count({ where: { job: { companyId }, status: ApplicationStatus.OFFERED } }),
        this.prisma.application.count({ where: { job: { companyId }, status: ApplicationStatus.HIRED } }),
        this.prisma.application.count({ where: { job: { companyId }, status: ApplicationStatus.REJECTED } }),
      ])

      return { pending, reviewing, interviewing, offered, hired, rejected, total: pending + reviewing + interviewing + offered + hired + rejected }
    }

    return {}
  }
}