import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { UserRole, UserStatus, JobStatus, Prisma } from '@prisma/client'

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats() {
    const [
      totalUsers,
      totalCandidates,
      totalCompanies,
      totalAdmins,
      activeUsers,
      pendingVerification,
      suspendedUsers,
      totalJobs,
      publishedJobs,
      draftJobs,
      expiredJobs,
      totalApplications,
      pendingApplications,
      totalTransactions,
      completedTransactions,
      totalRevenue,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: UserRole.CANDIDATE } }),
      this.prisma.user.count({ where: { role: UserRole.COMPANY } }),
      this.prisma.user.count({ where: { role: UserRole.ADMIN } }),
      this.prisma.user.count({ where: { status: UserStatus.ACTIVE } }),
      this.prisma.user.count({ where: { status: UserStatus.PENDING_VERIFICATION } }),
      this.prisma.user.count({ where: { status: UserStatus.SUSPENDED } }),
      this.prisma.job.count(),
      this.prisma.job.count({ where: { status: JobStatus.PUBLISHED } }),
      this.prisma.job.count({ where: { status: JobStatus.DRAFT } }),
      this.prisma.job.count({ where: { status: JobStatus.EXPIRED } }),
      this.prisma.application.count(),
      this.prisma.application.count({ where: { status: 'PENDING' } }),
      this.prisma.transaction.count(),
      this.prisma.transaction.count({ where: { status: 'COMPLETED' } }),
      this.prisma.transaction.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amount: true },
      }),
    ])

    const usersByRole = await this.prisma.user.groupBy({
      by: ['role'],
      _count: true,
    })

    const jobsByStatus = await this.prisma.job.groupBy({
      by: ['status'],
      _count: true,
    })

    const recentUsers = await this.prisma.user.findMany({
      take: 10,
      orderBy: { createdAt: 'DESC' },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, status: true, createdAt: true },
    })

    const recentJobs = await this.prisma.job.findMany({
      take: 10,
      orderBy: { createdAt: 'DESC' },
      include: { company: { select: { id: true, firstName: true, lastName: true, companyProfile: { select: { name: true } } } } },
    })

    return {
      users: {
        total: totalUsers,
        byRole: usersByRole.reduce((acc, item) => ({ ...acc, [item.role]: item._count }), {}),
        active: activeUsers,
        pendingVerification,
        suspended: suspendedUsers,
      },
      jobs: {
        total: totalJobs,
        byStatus: jobsByStatus.reduce((acc, item) => ({ ...acc, [item.status]: item._count }), {}),
        published: publishedJobs,
        draft: draftJobs,
        expired: expiredJobs,
      },
      applications: {
        total: totalApplications,
        pending: pendingApplications,
      },
      transactions: {
        total: totalTransactions,
        completed: completedTransactions,
        totalRevenue: totalRevenue._sum.amount || 0,
      },
      recentUsers,
      recentJobs,
    }
  }

  async getUsers(page = 1, limit = 20, role?: UserRole, status?: UserStatus, search?: string) {
    const where: Prisma.UserWhereInput = {}
    if (role) where.role = role
    if (status) where.status = status
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          avatar: true,
          role: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          _count: { select: { applications: true, jobs: true, transactions: true } },
        },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ])

    return { data: users, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async updateUserStatus(userId: string, status: UserStatus) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new Error('User not found')
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { status },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, status: true },
    })
  }

  async updateUserRole(userId: string, role: UserRole) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new Error('User not found')
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, status: true },
    })
  }

  async deleteUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new Error('User not found')
    }

    await this.prisma.user.delete({ where: { id: userId } })
    return { message: 'User deleted successfully' }
  }

  async getJobs(page = 1, limit = 20, status?: JobStatus, search?: string) {
    const where: Prisma.JobWhereInput = {}
    if (status) where.status = status
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { company: { firstName: { contains: search, mode: 'insensitive' } } },
        { company: { lastName: { contains: search, mode: 'insensitive' } } },
      ]
    }

    const [jobs, total] = await Promise.all([
      this.prisma.job.findMany({
        where,
        include: {
          company: { select: { id: true, firstName: true, lastName: true, companyProfile: { select: { name: true } } } },
          categories: true,
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.job.count({ where }),
    ])

    return { data: jobs, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async updateJobStatus(jobId: string, status: JobStatus) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } })
    if (!job) {
      throw new Error('Job not found')
    }

    return this.prisma.job.update({
      where: { id: jobId },
      data: { status },
    })
  }

  async deleteJob(jobId: string) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } })
    if (!job) {
      throw new Error('Job not found')
    }

    await this.prisma.job.delete({ where: { id: jobId } })
    return { message: 'Job deleted successfully' }
  }

  async getTransactions(page = 1, limit = 20, status?: string) {
    const where: Prisma.TransactionWhereInput = {}
    if (status) where.status = status as any

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
          job: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ])

    return { data: transactions, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async getSystemHealth() {
    const dbStatus = await this.prisma.$queryRaw`SELECT 1`.then(() => 'healthy').catch(() => 'unhealthy')

    const [
      totalUsers,
      totalJobs,
      totalApplications,
      totalTransactions,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.job.count(),
      this.prisma.application.count(),
      this.prisma.transaction.count(),
    ])

    return {
      database: dbStatus,
      timestamp: new Date(),
      counts: { totalUsers, totalJobs, totalApplications, totalTransactions },
    }
  }
}