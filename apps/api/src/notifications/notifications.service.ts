import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { NotificationType } from '@prisma/client'
import { Prisma } from '@prisma/client'

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, data: {
    type: NotificationType
    title: string
    message: string
    data?: any
    actionUrl?: string
  }) {
    return this.prisma.notification.create({
      data: {
        userId,
        type: data.type,
        title: data.title,
        message: data.message,
        data: data.data,
        actionUrl: data.actionUrl,
      },
    })
  }

  async findAll(userId: string, unreadOnly = false, page = 1, limit = 20) {
    const where: Prisma.NotificationWhereInput = { userId }
    if (unreadOnly) where.readAt = null

    const [notifications, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ])

    return { data: notifications, meta: { total, page, limit, totalPages: Math.ceil(total / limit), unreadCount } }
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { userId, readAt: null },
    })
    return { count }
  }

  async markAsRead(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    })

    if (!notification) {
      throw new NotFoundException('Notification not found')
    }

    if (notification.userId !== userId) {
      throw new ForbiddenException('Not your notification')
    }

    if (notification.readAt) {
      return notification
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: new Date() },
    })
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    })
    return { message: 'All notifications marked as read' }
  }

  async delete(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    })

    if (!notification) {
      throw new NotFoundException('Notification not found')
    }

    if (notification.userId !== userId) {
      throw new ForbiddenException('Not your notification')
    }

    await this.prisma.notification.delete({ where: { id: notificationId } })
    return { message: 'Notification deleted' }
  }

  async deleteAllRead(userId: string) {
    await this.prisma.notification.deleteMany({
      where: { userId, readAt: { not: null } },
    })
    return { message: 'All read notifications deleted' }
  }
}