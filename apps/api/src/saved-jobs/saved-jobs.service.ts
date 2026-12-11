import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class SavedJobsService {
  constructor(private prisma: PrismaService) {}

  async save(candidateId: string, jobId: string) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } })
    if (!job) {
      throw new NotFoundException('Job not found')
    }

    const existing = await this.prisma.savedJob.findUnique({
      where: { candidateId_jobId: { candidateId, jobId } },
    })

    if (existing) {
      throw new ConflictException('Job already saved')
    }

    return this.prisma.savedJob.create({
      data: { candidateId, jobId },
      include: {
        job: {
          include: {
            company: { select: { id: true, firstName: true, lastName: true, avatar: true, companyProfile: { select: { name: true, logo: true } } } },
            categories: true,
          },
        },
      },
    })
  }

  async unsave(candidateId: string, jobId: string) {
    const saved = await this.prisma.savedJob.findUnique({
      where: { candidateId_jobId: { candidateId, jobId } },
    })

    if (!saved) {
      throw new NotFoundException('Saved job not found')
    }

    await this.prisma.savedJob.delete({ where: { id: saved.id } })
    return { message: 'Job removed from saved jobs' }
  }

  async findAll(candidateId: string, page = 1, limit = 20) {
    const [savedJobs, total] = await Promise.all([
      this.prisma.savedJob.findMany({
        where: { candidateId },
        include: {
          job: {
            include: {
              company: { select: { id: true, firstName: true, lastName: true, avatar: true, companyProfile: { select: { name: true, logo: true } } } },
              categories: true,
              skills: true,
              _count: { select: { applications: true, savedBy: true } },
            },
          },
        },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.savedJob.count({ where: { candidateId } }),
    ])

    return { data: savedJobs.map(s => s.job), meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async isSaved(candidateId: string, jobId: string) {
    const saved = await this.prisma.savedJob.findUnique({
      where: { candidateId_jobId: { candidateId, jobId } },
    })
    return { saved: !!saved }
  }

  async getCount(candidateId: string) {
    const count = await this.prisma.savedJob.count({ where: { candidateId } })
    return { count }
  }
}