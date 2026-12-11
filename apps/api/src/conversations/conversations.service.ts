import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { CreateConversationDto } from './dto/create-conversation.dto'
import { SendMessageDto } from './dto/send-message.dto'
import { UserRole, Prisma } from '@prisma/client'

@Injectable()
export class ConversationsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateConversationDto) {
    const participantIds = dto.participants.map(p => p.userId)

    if (!participantIds.includes(userId)) {
      participantIds.push(userId)
    }

    const existingConversation = await this.prisma.conversation.findFirst({
      where: {
        participants: {
          every: { userId: { in: participantIds } },
        },
        jobId: dto.jobId,
        applicationId: dto.applicationId,
      },
      include: {
        participants: { include: { user: { select: { id: true, firstName: true, lastName: true, avatar: true } } } },
        messages: { take: 1, orderBy: { createdAt: 'DESC' } },
      },
    })

    if (existingConversation) {
      return existingConversation
    }

    const conversation = await this.prisma.conversation.create({
      data: {
        jobId: dto.jobId,
        applicationId: dto.applicationId,
        subject: dto.subject,
        participants: {
          create: participantIds.map(userId => ({ userId })),
        },
      },
      include: {
        participants: { include: { user: { select: { id: true, firstName: true, lastName: true, avatar: true } } } },
        messages: { take: 1, orderBy: { createdAt: 'DESC' } },
      },
    })

    return conversation
  }

  async findAll(userId: string, page = 1, limit = 20) {
    const where: Prisma.ConversationWhereInput = {
      participants: { some: { userId } },
    }

    const [conversations, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where,
        include: {
          participants: {
            include: { user: { select: { id: true, firstName: true, lastName: true, avatar: true, role: true } } },
          },
          messages: {
            take: 1,
            orderBy: { createdAt: 'DESC' },
            include: { sender: { select: { id: true, firstName: true, lastName: true } } },
          },
          job: { select: { id: true, title: true } },
          application: { select: { id: true, status: true } },
        },
        orderBy: { updatedAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.conversation.count({ where }),
    ])

    const conversationsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await this.prisma.message.count({
          where: {
            conversationId: conv.id,
            senderId: { not: userId },
            readAt: null,
          },
        })
        return { ...conv, unreadCount }
      })
    )

    return { data: conversationsWithUnread, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findOne(id: string, userId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: {
        participants: {
          include: { user: { select: { id: true, firstName: true, lastName: true, avatar: true, role: true, email: true } } },
        },
        job: { select: { id: true, title: true, companyId: true } },
        application: { select: { id: true, status: true, candidateId: true } },
      },
    })

    if (!conversation) {
      throw new NotFoundException('Conversation not found')
    }

    const isParticipant = conversation.participants.some(p => p.userId === userId)
    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant in this conversation')
    }

    return conversation
  }

  async getMessages(conversationId: string, userId: string, page = 1, limit = 50) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { participants: { select: { userId: true } } },
    })

    if (!conversation) {
      throw new NotFoundException('Conversation not found')
    }

    const isParticipant = conversation.participants.some(p => p.userId === userId)
    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant in this conversation')
    }

    const [messages, total] = await Promise.all([
      this.prisma.message.findMany({
        where: { conversationId },
        include: { sender: { select: { id: true, firstName: true, lastName: true, avatar: true } } },
        orderBy: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.message.count({ where: { conversationId } }),
    ])

    return { data: messages.reverse(), meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async sendMessage(conversationId: string, userId: string, dto: SendMessageDto) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { participants: { select: { userId: true } } },
    })

    if (!conversation) {
      throw new NotFoundException('Conversation not found')
    }

    const isParticipant = conversation.participants.some(p => p.userId === userId)
    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant in this conversation')
    }

    const message = await this.prisma.message.create({
      data: {
        conversationId,
        senderId: userId,
        content: dto.content,
        type: dto.type || 'TEXT',
        attachmentUrl: dto.attachmentUrl,
        attachmentName: dto.attachmentName,
        attachmentType: dto.attachmentType,
      },
      include: { sender: { select: { id: true, firstName: true, lastName: true, avatar: true } } },
    })

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    })

    const otherParticipants = conversation.participants.filter(p => p.userId !== userId)

    for (const participant of otherParticipants) {
      await this.prisma.notification.create({
        data: {
          userId: participant.userId,
          type: 'NEW_MESSAGE',
          title: 'New Message',
          message: `You have a new message`,
          data: { conversationId, messageId: message.id },
        },
      })
    }

    return message
  }

  async markAsRead(conversationId: string, userId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { participants: { select: { userId: true } } },
    })

    if (!conversation) {
      throw new NotFoundException('Conversation not found')
    }

    const isParticipant = conversation.participants.some(p => p.userId === userId)
    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant in this conversation')
    }

    await this.prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        readAt: null,
      },
      data: { readAt: new Date() },
    })

    return { message: 'Messages marked as read' }
  }

  async getUnreadCount(userId: string) {
    const conversations = await this.prisma.conversation.findMany({
      where: { participants: { some: { userId } } },
      select: { id: true },
    })

    const conversationIds = conversations.map(c => c.id)

    const unreadCount = await this.prisma.message.count({
      where: {
        conversationId: { in: conversationIds },
        senderId: { not: userId },
        readAt: null,
      },
    })

    return { unreadCount }
  }

  async deleteConversation(id: string, userId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: { participants: { select: { userId: true } } },
    })

    if (!conversation) {
      throw new NotFoundException('Conversation not found')
    }

    const isParticipant = conversation.participants.some(p => p.userId === userId)
    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant in this conversation')
    }

    await this.prisma.conversation.delete({ where: { id } })
    return { message: 'Conversation deleted successfully' }
  }
}