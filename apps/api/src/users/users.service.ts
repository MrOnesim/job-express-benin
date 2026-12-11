import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { ChangePasswordDto } from './dto/change-password.dto'
import * as bcrypt from 'bcrypt'
import { UserRole, UserStatus, Prisma } from '@prisma/client'
import { v4 as uuidv4 } from 'uuid'

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
        role: true,
        status: true,
        bio: true,
        location: true,
        linkedinUrl: true,
        githubUrl: true,
        portfolioUrl: true,
        preferredLanguage: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            applications: true,
            sentMessages: true,
            receivedRatings: true,
            transactions: true,
          },
        },
      },
    })

    if (!user) {
      throw new NotFoundException('User not found')
    }

    return user
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      throw new NotFoundException('User not found')
    }

    if (dto.email && dto.email !== user.email) {
      const existingUser = await this.prisma.user.findUnique({
        where: { email: dto.email },
      })
      if (existingUser) {
        throw new ConflictException('Email already in use')
      }
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        bio: dto.bio,
        location: dto.location,
        linkedinUrl: dto.linkedinUrl,
        githubUrl: dto.githubUrl,
        portfolioUrl: dto.portfolioUrl,
        preferredLanguage: dto.preferredLanguage,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
        role: true,
        status: true,
        bio: true,
        location: true,
        linkedinUrl: true,
        githubUrl: true,
        portfolioUrl: true,
        preferredLanguage: true,
        updatedAt: true,
      },
    })
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match')
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user || !user.password) {
      throw new NotFoundException('User not found')
    }

    const passwordMatches = await bcrypt.compare(dto.currentPassword, user.password)
    if (!passwordMatches) {
      throw new BadRequestException('Current password is incorrect')
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 12)

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    })

    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })

    return { message: 'Password changed successfully. Please login again.' }
  }

  async updateAvatar(userId: string, avatarUrl: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      throw new NotFoundException('User not found')
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { avatar: avatarUrl },
      select: {
        id: true,
        avatar: true,
      },
    })
  }

  async deleteAccount(userId: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user || !user.password) {
      throw new NotFoundException('User not found')
    }

    const passwordMatches = await bcrypt.compare(password, user.password)
    if (!passwordMatches) {
      throw new BadRequestException('Password is incorrect')
    }

    await this.prisma.user.delete({
      where: { id: userId },
    })

    return { message: 'Account deleted successfully' }
  }

  async getUserById(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        role: true,
        status: true,
        bio: true,
        location: true,
        linkedinUrl: true,
        githubUrl: true,
        portfolioUrl: true,
        createdAt: true,
        _count: {
          select: {
            applications: true,
            receivedRatings: true,
          },
        },
      },
    })

    if (!user) {
      throw new NotFoundException('User not found')
    }

    const avgRating = await this.prisma.rating.aggregate({
      where: { targetId: userId },
      _avg: { score: true },
      _count: { score: true },
    })

    return {
      ...user,
      averageRating: avgRating._avg.score || 0,
      totalRatings: avgRating._count.score || 0,
    }
  }

  async getCandidateProfile(userId: string) {
    const user = await this.getUserById(userId)

    if (user.role !== UserRole.CANDIDATE) {
      throw new BadRequestException('User is not a candidate')
    }

    const candidateProfile = await this.prisma.candidateProfile.findUnique({
      where: { userId },
      include: {
        skills: {
          include: { skill: true },
        },
        educations: true,
        experiences: true,
        certifications: true,
        languages: true,
        preferredCategories: {
          include: { category: true },
        },
      },
    })

    return {
      ...user,
      candidateProfile,
    }
  }

  async getCompanyProfile(userId: string) {
    const user = await this.getUserById(userId)

    if (user.role !== UserRole.COMPANY) {
      throw new BadRequestException('User is not a company')
    }

    const companyProfile = await this.prisma.companyProfile.findUnique({
      where: { userId },
      include: {
        locations: true,
        socialLinks: true,
        jobs: {
          where: { status: 'PUBLISHED' },
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: { jobs: true, followers: true },
        },
      },
    })

    return {
      ...user,
      companyProfile,
    }
  }

  async followCompany(userId: string, companyId: string) {
    if (userId === companyId) {
      throw new BadRequestException('Cannot follow yourself')
    }

    const company = await this.prisma.user.findUnique({
      where: { id: companyId, role: UserRole.COMPANY },
    })

    if (!company) {
      throw new NotFoundException('Company not found')
    }

    const existingFollow = await this.prisma.companyFollow.findUnique({
      where: {
        userId_companyId: { userId, companyId },
      },
    })

    if (existingFollow) {
      throw new ConflictException('Already following this company')
    }

    await this.prisma.companyFollow.create({
      data: { userId, companyId },
    })

    return { message: 'Company followed successfully' }
  }

  async unfollowCompany(userId: string, companyId: string) {
    await this.prisma.companyFollow.delete({
      where: {
        userId_companyId: { userId, companyId },
      },
    })

    return { message: 'Company unfollowed successfully' }
  }

  async getFollowedCompanies(userId: string) {
    return this.prisma.companyFollow.findMany({
      where: { userId },
      include: {
        company: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
            companyProfile: {
              select: {
                name: true,
                logo: true,
                industry: true,
                location: true,
              },
            },
          },
        },
      },
    })
  }

  async getDashboardStats(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    })

    if (!user) {
      throw new NotFoundException('User not found')
    }

    if (user.role === UserRole.CANDIDATE) {
      const [applicationsCount, savedJobsCount, interviewsCount] = await Promise.all([
        this.prisma.application.count({ where: { candidateId: userId } }),
        this.prisma.savedJob.count({ where: { candidateId: userId } }),
        this.prisma.application.count({
          where: { candidateId: userId, status: 'INTERVIEWING' },
        }),
      ])

      return {
        applicationsCount,
        savedJobsCount,
        interviewsCount,
        profileViews: 0,
      }
    }

    if (user.role === UserRole.COMPANY) {
      const [jobsCount, activeJobsCount, applicationsReceivedCount, followersCount] =
        await Promise.all([
          this.prisma.job.count({ where: { companyId: userId } }),
          this.prisma.job.count({ where: { companyId: userId, status: 'PUBLISHED' } }),
          this.prisma.application.count({ where: { job: { companyId: userId } } }),
          this.prisma.companyFollow.count({ where: { companyId: userId } }),
        ])

      return {
        jobsCount,
        activeJobsCount,
        applicationsReceivedCount,
        followersCount,
      }
    }

    return {}
  }
}