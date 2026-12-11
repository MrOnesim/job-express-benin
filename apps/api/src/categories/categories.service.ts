import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { Prisma } from '@prisma/client'

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  async create(data: { name: string; slug: string; description?: string; icon?: string; parentId?: string }) {
    const existing = await this.prisma.category.findUnique({ where: { slug: data.slug } })
    if (existing) {
      throw new ConflictException('Category slug already exists')
    }

    if (data.parentId) {
      const parent = await this.prisma.category.findUnique({ where: { id: data.parentId } })
      if (!parent) {
        throw new NotFoundException('Parent category not found')
      }
    }

    return this.prisma.category.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        icon: data.icon,
        parentId: data.parentId,
      },
    })
  }

  async findAll(parentId?: string) {
    const where: Prisma.CategoryWhereInput = {}
    if (parentId) {
      where.parentId = parentId
    } else {
      where.parentId = null
    }

    return this.prisma.category.findMany({
      where,
      include: {
        children: true,
        _count: { select: { jobs: true } },
      },
      orderBy: { name: 'ASC' },
    })
  }

  async findAllFlat() {
    return this.prisma.category.findMany({
      orderBy: { name: 'ASC' },
      include: { _count: { select: { jobs: true } } },
    })
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
        _count: { select: { jobs: true } },
      },
    })

    if (!category) {
      throw new NotFoundException('Category not found')
    }

    return category
  }

  async findBySlug(slug: string) {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: {
        parent: true,
        children: true,
        _count: { select: { jobs: true } },
      },
    })

    if (!category) {
      throw new NotFoundException('Category not found')
    }

    return category
  }

  async update(id: string, data: { name?: string; description?: string; icon?: string; parentId?: string }) {
    const category = await this.prisma.category.findUnique({ where: { id } })
    if (!category) {
      throw new NotFoundException('Category not found')
    }

    if (data.parentId) {
      if (data.parentId === id) {
        throw new ConflictException('Category cannot be its own parent')
      }
      const parent = await this.prisma.category.findUnique({ where: { id: data.parentId } })
      if (!parent) {
        throw new NotFoundException('Parent category not found')
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        icon: data.icon,
        parentId: data.parentId,
      },
    })
  }

  async delete(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } })
    if (!category) {
      throw new NotFoundException('Category not found')
    }

    const childrenCount = await this.prisma.category.count({ where: { parentId: id } })
    if (childrenCount > 0) {
      throw new ConflictException('Cannot delete category with children. Delete children first.')
    }

    const jobsCount = await this.prisma.job.count({ where: { categories: { some: { id } } } })
    if (jobsCount > 0) {
      throw new ConflictException('Cannot delete category with associated jobs')
    }

    await this.prisma.category.delete({ where: { id } })
    return { message: 'Category deleted successfully' }
  }

  async getStats() {
    const categories = await this.prisma.category.findMany({
      include: { _count: { select: { jobs: true } } },
    })

    return categories.map(cat => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      jobsCount: cat._count.jobs,
    }))
  }
}