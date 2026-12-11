import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { Prisma } from '@prisma/client'

@Injectable()
export class SkillsService {
  constructor(private prisma: PrismaService) {}

  async create(data: { name: string; slug: string; category?: string }) {
    const existing = await this.prisma.skill.findUnique({ where: { slug: data.slug } })
    if (existing) {
      throw new ConflictException('Skill slug already exists')
    }

    return this.prisma.skill.create({
      data: {
        name: data.name,
        slug: data.slug,
        category: data.category,
      },
    })
  }

  async findAll(category?: string, search?: string, page = 1, limit = 50) {
    const where: Prisma.SkillWhereInput = {}
    if (category) where.category = category
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [skills, total] = await Promise.all([
      this.prisma.skill.findMany({
        where,
        include: { _count: { select: { jobs: true, candidateProfiles: true } } },
        orderBy: { name: 'ASC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.skill.count({ where }),
    ])

    return { data: skills, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findAllFlat() {
    return this.prisma.skill.findMany({
      orderBy: { name: 'ASC' },
      select: { id: true, name: true, slug: true, category: true },
    })
  }

  async findOne(id: string) {
    const skill = await this.prisma.skill.findUnique({
      where: { id },
      include: { _count: { select: { jobs: true, candidateProfiles: true } } },
    })

    if (!skill) {
      throw new NotFoundException('Skill not found')
    }

    return skill
  }

  async findBySlug(slug: string) {
    const skill = await this.prisma.skill.findUnique({
      where: { slug },
      include: { _count: { select: { jobs: true, candidateProfiles: true } } },
    })

    if (!skill) {
      throw new NotFoundException('Skill not found')
    }

    return skill
  }

  async getCategories() {
    const skills = await this.prisma.skill.findMany({
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'ASC' },
    })

    return skills.map(s => s.category).filter(Boolean)
  }

  async getPopular(limit = 20) {
    return this.prisma.skill.findMany({
      include: { _count: { select: { jobs: true, candidateProfiles: true } } },
      orderBy: { jobs: { _count: 'DESC' } },
      take: limit,
    })
  }

  async update(id: string, data: { name?: string; category?: string }) {
    const skill = await this.prisma.skill.findUnique({ where: { id } })
    if (!skill) {
      throw new NotFoundException('Skill not found')
    }

    return this.prisma.skill.update({
      where: { id },
      data: {
        name: data.name,
        category: data.category,
      },
    })
  }

  async delete(id: string) {
    const skill = await this.prisma.skill.findUnique({ where: { id } })
    if (!skill) {
      throw new NotFoundException('Skill not found')
    }

    const jobsCount = await this.prisma.job.count({ where: { skills: { some: { id } } } })
    const candidatesCount = await this.prisma.candidateProfile.count({ where: { skills: { some: { skillId: id } } } })

    if (jobsCount > 0 || candidatesCount > 0) {
      throw new ConflictException('Cannot delete skill with associated jobs or candidates')
    }

    await this.prisma.skill.delete({ where: { id } })
    return { message: 'Skill deleted successfully' }
  }
}