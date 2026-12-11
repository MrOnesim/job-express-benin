import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { Prisma } from '@prisma/client'

@Injectable()
export class CompanyProfilesService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string) {
    const profile = await this.prisma.companyProfile.findUnique({
      where: { userId },
      include: {
        locations: true,
        socialLinks: true,
        user: {
          select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatar: true },
        },
      },
    })

    if (!profile) {
      throw new NotFoundException('Company profile not found')
    }

    return profile
  }

  async createOrUpdate(userId: string, data: {
    name: string
    slug?: string
    description?: string
    industry?: string
    size?: string
    website?: string
    foundedYear?: number
    location?: string
    logo?: string
    coverImage?: string
  }) {
    const existing = await this.prisma.companyProfile.findUnique({ where: { userId } })

    if (existing) {
      return this.prisma.companyProfile.update({
        where: { userId },
        data,
        include: { locations: true, socialLinks: true },
      })
    }

    const slug = data.slug || data.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')

    const slugExists = await this.prisma.companyProfile.findUnique({ where: { slug } })
    if (slugExists) {
      throw new ConflictException('Company slug already exists')
    }

    return this.prisma.companyProfile.create({
      data: { userId, ...data, slug },
      include: { locations: true, socialLinks: true },
    })
  }

  async addLocation(userId: string, data: {
    address: string
    city: string
    region?: string
    country: string
    isHeadquarters?: boolean
  }) {
    await this.getProfile(userId)

    if (data.isHeadquarters) {
      await this.prisma.companyLocation.updateMany({
        where: { companyProfileId: userId, isHeadquarters: true },
        data: { isHeadquarters: false },
      })
    }

    return this.prisma.companyLocation.create({
      data: { companyProfileId: userId, ...data },
    })
  }

  async updateLocation(userId: string, locationId: string, data: Partial<{
    address: string
    city: string
    region: string
    country: string
    isHeadquarters: boolean
  }>) {
    const location = await this.prisma.companyLocation.findUnique({ where: { id: locationId } })
    if (!location || location.companyProfileId !== userId) {
      throw new NotFoundException('Location not found')
    }

    if (data.isHeadquarters) {
      await this.prisma.companyLocation.updateMany({
        where: { companyProfileId: userId, isHeadquarters: true },
        data: { isHeadquarters: false },
      })
    }

    return this.prisma.companyLocation.update({ where: { id: locationId }, data })
  }

  async deleteLocation(userId: string, locationId: string) {
    const location = await this.prisma.companyLocation.findUnique({ where: { id: locationId } })
    if (!location || location.companyProfileId !== userId) {
      throw new NotFoundException('Location not found')
    }

    await this.prisma.companyLocation.delete({ where: { id: locationId } })
    return { message: 'Location deleted' }
  }

  async addSocialLink(userId: string, data: {
    platform: string
    url: string
  }) {
    await this.getProfile(userId)

    const existing = await this.prisma.companySocialLink.findUnique({
      where: { companyProfileId_platform: { companyProfileId: userId, platform: data.platform } },
    })

    if (existing) {
      throw new ConflictException('Social link for this platform already exists')
    }

    return this.prisma.companySocialLink.create({
      data: { companyProfileId: userId, ...data },
    })
  }

  async deleteSocialLink(userId: string, platform: string) {
    await this.prisma.companySocialLink.delete({
      where: { companyProfileId_platform: { companyProfileId: userId, platform } },
    })
    return { message: 'Social link deleted' }
  }

  async getPublicProfile(userId: string) {
    const profile = await this.prisma.companyProfile.findUnique({
      where: { userId },
      include: {
        locations: true,
        socialLinks: true,
        user: {
          select: { id: true, firstName: true, lastName: true, avatar: true, createdAt: true },
        },
        jobs: {
          where: { status: 'PUBLISHED' },
          take: 10,
          orderBy: { createdAt: 'DESC' },
          select: { id: true, title: true, type: true, location: true, createdAt: true },
        },
        _count: {
          select: { jobs: true, followers: true },
        },
      },
    })

    if (!profile) {
      throw new NotFoundException('Company profile not found')
    }

    return profile
  }

  async follow(userId: string, companyId: string) {
    if (userId === companyId) {
      throw new ForbiddenException('Cannot follow yourself')
    }

    const company = await this.prisma.user.findUnique({
      where: { id: companyId, role: 'COMPANY' },
    })

    if (!company) {
      throw new NotFoundException('Company not found')
    }

    const existing = await this.prisma.companyFollow.findUnique({
      where: { userId_companyId: { userId, companyId } },
    })

    if (existing) {
      throw new ConflictException('Already following this company')
    }

    await this.prisma.companyFollow.create({ data: { userId, companyId } })
    return { message: 'Company followed successfully' }
  }

  async unfollow(userId: string, companyId: string) {
    await this.prisma.companyFollow.delete({
      where: { userId_companyId: { userId, companyId } },
    })
    return { message: 'Company unfollowed successfully' }
  }

  async getFollowers(companyId: string, page = 1, limit = 20) {
    const [followers, total] = await Promise.all([
      this.prisma.companyFollow.findMany({
        where: { companyId },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, avatar: true, email: true, location: true } },
        },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.companyFollow.count({ where: { companyId } }),
    ])

    return { data: followers, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async getStats(companyId: string) {
    const [
      totalJobs,
      publishedJobs,
      draftJobs,
      totalApplications,
      pendingApplications,
      totalFollowers,
      totalViews,
    ] = await Promise.all([
      this.prisma.job.count({ where: { companyId } }),
      this.prisma.job.count({ where: { companyId, status: 'PUBLISHED' } }),
      this.prisma.job.count({ where: { companyId, status: 'DRAFT' } }),
      this.prisma.application.count({ where: { job: { companyId } } }),
      this.prisma.application.count({ where: { job: { companyId }, status: 'PENDING' } }),
      this.prisma.companyFollow.count({ where: { companyId } }),
      this.prisma.job.aggregate({ where: { companyId }, _sum: { views: true } }),
    ])

    return {
      totalJobs,
      publishedJobs,
      draftJobs,
      totalApplications,
      pendingApplications,
      totalFollowers,
      totalViews: totalViews._sum.views || 0,
    }
  }
}