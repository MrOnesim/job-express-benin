import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { Prisma, ExperienceLevel, WorkMode, Currency, Availability, LanguageProficiency } from '@prisma/client'

@Injectable()
export class CandidateProfilesService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string) {
    const profile = await this.prisma.candidateProfile.findUnique({
      where: { userId },
      include: {
        skills: { include: { skill: true } },
        educations: true,
        experiences: true,
        certifications: true,
        languages: true,
        preferredCategories: { include: { category: true } },
        user: {
          select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatar: true, location: true, bio: true },
        },
      },
    })

    if (!profile) {
      throw new NotFoundException('Candidate profile not found')
    }

    return profile
  }

  async createOrUpdate(userId: string, data: {
    headline?: string
    summary?: string
    experienceLevel?: ExperienceLevel
    availability?: Availability
    expectedSalaryMin?: number
    expectedSalaryMax?: number
    currency?: Currency
    preferredWorkMode?: WorkMode
    preferredLocations?: string[]
    willingToRelocate?: boolean
    portfolioUrl?: string
    githubUrl?: string
    linkedinUrl?: string
  }) {
    const existing = await this.prisma.candidateProfile.findUnique({ where: { userId } })

    if (existing) {
      return this.prisma.candidateProfile.update({
        where: { userId },
        data,
        include: { skills: { include: { skill: true } }, educations: true, experiences: true },
      })
    }

    return this.prisma.candidateProfile.create({
      data: { userId, ...data },
      include: { skills: { include: { skill: true } }, educations: true, experiences: true },
    })
  }

  async addSkill(userId: string, skillId: string, level: string) {
    await this.getProfile(userId)

    const existing = await this.prisma.candidateSkill.findUnique({
      where: { candidateProfileId_skillId: { candidateProfileId: userId, skillId } },
    })

    if (existing) {
      throw new ConflictException('Skill already added')
    }

    return this.prisma.candidateSkill.create({
      data: { candidateProfileId: userId, skillId, level },
      include: { skill: true },
    })
  }

  async removeSkill(userId: string, skillId: string) {
    await this.getProfile(userId)

    await this.prisma.candidateSkill.delete({
      where: { candidateProfileId_skillId: { candidateProfileId: userId, skillId } },
    })

    return { message: 'Skill removed' }
  }

  async addEducation(userId: string, data: {
    institution: string
    degree: string
    fieldOfStudy: string
    startDate: Date
    endDate?: Date
    current?: boolean
    description?: string
  }) {
    await this.getProfile(userId)

    return this.prisma.education.create({
      data: { candidateProfileId: userId, ...data },
    })
  }

  async updateEducation(userId: string, educationId: string, data: Partial<{
    institution: string
    degree: string
    fieldOfStudy: string
    startDate: Date
    endDate: Date
    current: boolean
    description: string
  }>) {
    const education = await this.prisma.education.findUnique({ where: { id: educationId } })
    if (!education || education.candidateProfileId !== userId) {
      throw new NotFoundException('Education not found')
    }

    return this.prisma.education.update({ where: { id: educationId }, data })
  }

  async deleteEducation(userId: string, educationId: string) {
    const education = await this.prisma.education.findUnique({ where: { id: educationId } })
    if (!education || education.candidateProfileId !== userId) {
      throw new NotFoundException('Education not found')
    }

    await this.prisma.education.delete({ where: { id: educationId } })
    return { message: 'Education deleted' }
  }

  async addExperience(userId: string, data: {
    company: string
    position: string
    description?: string
    startDate: Date
    endDate?: Date
    current?: boolean
    location?: string
  }) {
    await this.getProfile(userId)

    return this.prisma.experience.create({
      data: { candidateProfileId: userId, ...data },
    })
  }

  async updateExperience(userId: string, experienceId: string, data: Partial<{
    company: string
    position: string
    description: string
    startDate: Date
    endDate: Date
    current: boolean
    location: string
  }>) {
    const experience = await this.prisma.experience.findUnique({ where: { id: experienceId } })
    if (!experience || experience.candidateProfileId !== userId) {
      throw new NotFoundException('Experience not found')
    }

    return this.prisma.experience.update({ where: { id: experienceId }, data })
  }

  async deleteExperience(userId: string, experienceId: string) {
    const experience = await this.prisma.experience.findUnique({ where: { id: experienceId } })
    if (!experience || experience.candidateProfileId !== userId) {
      throw new NotFoundException('Experience not found')
    }

    await this.prisma.experience.delete({ where: { id: experienceId } })
    return { message: 'Experience deleted' }
  }

  async addCertification(userId: string, data: {
    name: string
    issuer: string
    issueDate: Date
    expiryDate?: Date
    credentialId?: string
    credentialUrl?: string
  }) {
    await this.getProfile(userId)

    return this.prisma.certification.create({
      data: { candidateProfileId: userId, ...data },
    })
  }

  async deleteCertification(userId: string, certificationId: string) {
    const cert = await this.prisma.certification.findUnique({ where: { id: certificationId } })
    if (!cert || cert.candidateProfileId !== userId) {
      throw new NotFoundException('Certification not found')
    }

    await this.prisma.certification.delete({ where: { id: certificationId } })
    return { message: 'Certification deleted' }
  }

  async addLanguage(userId: string, data: {
    language: string
    proficiency: LanguageProficiency
  }) {
    await this.getProfile(userId)

    const existing = await this.prisma.candidateLanguage.findUnique({
      where: { candidateProfileId_language: { candidateProfileId: userId, language: data.language } },
    })

    if (existing) {
      throw new ConflictException('Language already added')
    }

    return this.prisma.candidateLanguage.create({
      data: { candidateProfileId: userId, ...data },
    })
  }

  async deleteLanguage(userId: string, language: string) {
    await this.prisma.candidateLanguage.delete({
      where: { candidateProfileId_language: { candidateProfileId: userId, language } },
    })
    return { message: 'Language deleted' }
  }

  async addPreferredCategory(userId: string, categoryId: string) {
    await this.getProfile(userId)

    const existing = await this.prisma.preferredCategory.findUnique({
      where: { candidateProfileId_categoryId: { candidateProfileId: userId, categoryId } },
    })

    if (existing) {
      throw new ConflictException('Category already added')
    }

    return this.prisma.preferredCategory.create({
      data: { candidateProfileId: userId, categoryId },
      include: { category: true },
    })
  }

  async removePreferredCategory(userId: string, categoryId: string) {
    await this.prisma.preferredCategory.delete({
      where: { candidateProfileId_categoryId: { candidateProfileId: userId, categoryId } },
    })
    return { message: 'Preferred category removed' }
  }

  async getPublicProfile(userId: string) {
    const profile = await this.prisma.candidateProfile.findUnique({
      where: { userId },
      include: {
        skills: { include: { skill: true } },
        educations: true,
        experiences: true,
        certifications: true,
        languages: true,
        preferredCategories: { include: { category: true } },
        user: {
          select: { id: true, firstName: true, lastName: true, avatar: true, location: true, bio: true, createdAt: true },
        },
      },
    })

    if (!profile) {
      throw new NotFoundException('Profile not found')
    }

    return profile
  }
}