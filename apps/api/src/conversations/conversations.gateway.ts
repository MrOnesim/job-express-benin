import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
  OnGatewayInit,
} from '@nestjs/websockets'
import { Server, Socket } from 'socket.io'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../prisma/prisma.service'
import { Logger } from '@nestjs/common'

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/chat',
})
export class ConversationsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server

  private logger = new Logger(ConversationsGateway.name)
  private userSockets: Map<string, Set<string>> = new Map()

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService
  ) {}

  afterInit(server: Server) {
    this.logger.log('WebSocket gateway initialized')
  }

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1]

      if (!token) {
        this.logger.warn(`Client ${client.id} disconnected: No token provided`)
        client.disconnect()
        return
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      })

      client.data.user = payload
      client.data.userId = payload.sub

      if (!this.userSockets.has(payload.sub)) {
        this.userSockets.set(payload.sub, new Set())
      }
      this.userSockets.get(payload.sub)!.add(client.id)

      const conversations = await this.prisma.conversation.findMany({
        where: { participants: { some: { userId: payload.sub } } },
        select: { id: true },
      })

      for (const conv of conversations) {
        client.join(`conversation:${conv.id}`)
      }

      this.logger.log(`Client connected: ${client.id} (User: ${payload.sub})`)
      this.emitUserStatus(payload.sub, 'online')
    } catch (error) {
      this.logger.error(`Connection error for ${client.id}: ${error.message}`)
      client.disconnect()
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = client.data.userId
    if (userId) {
      const userSocketSet = this.userSockets.get(userId)
      if (userSocketSet) {
        userSocketSet.delete(client.id)
        if (userSocketSet.size === 0) {
          this.userSockets.delete(userId)
          this.emitUserStatus(userId, 'offline')
        }
      }
    }
    this.logger.log(`Client disconnected: ${client.id}`)
  }

  @SubscribeMessage('joinConversation')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string }
  ) {
    const userId = client.data.userId
    if (!userId) return { error: 'Not authenticated' }

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: data.conversationId },
      select: { participants: { select: { userId: true } } },
    })

    if (!conversation) {
      return { error: 'Conversation not found' }
    }

    const isParticipant = conversation.participants.some(p => p.userId === userId)
    if (!isParticipant) {
      return { error: 'Not a participant' }
    }

    client.join(`conversation:${data.conversationId}`)
    return { success: true }
  }

  @SubscribeMessage('leaveConversation')
  async handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string }
  ) {
    client.leave(`conversation:${data.conversationId}`)
    return { success: true }
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; content: string; type?: string; attachmentUrl?: string; attachmentName?: string; attachmentType?: string }
  ) {
    const userId = client.data.userId
    if (!userId) return { error: 'Not authenticated' }

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: data.conversationId },
      include: { participants: { select: { userId: true } } },
    })

    if (!conversation) {
      return { error: 'Conversation not found' }
    }

    const isParticipant = conversation.participants.some(p => p.userId === userId)
    if (!isParticipant) {
      return { error: 'Not a participant' }
    }

    const message = await this.prisma.message.create({
      data: {
        conversationId: data.conversationId,
        senderId: userId,
        content: data.content,
        type: data.type || 'TEXT',
        attachmentUrl: data.attachmentUrl,
        attachmentName: data.attachmentName,
        attachmentType: data.attachmentType,
      },
      include: { sender: { select: { id: true, firstName: true, lastName: true, avatar: true } } },
    })

    await this.prisma.conversation.update({
      where: { id: data.conversationId },
      data: { updatedAt: new Date() },
    })

    this.server.to(`conversation:${data.conversationId}`).emit('newMessage', message)

    const otherParticipants = conversation.participants.filter(p => p.userId !== userId)
    for (const participant of otherParticipants) {
      this.sendToUser(participant.userId, 'notification', {
        type: 'NEW_MESSAGE',
        title: 'New Message',
        message: 'You have a new message',
        data: { conversationId: data.conversationId, messageId: message.id },
      })

      await this.prisma.notification.create({
        data: {
          userId: participant.userId,
          type: 'NEW_MESSAGE',
          title: 'New Message',
          message: 'You have a new message',
          data: { conversationId: data.conversationId, messageId: message.id },
        },
      })
    }

    return { success: true, message }
  }

  @SubscribeMessage('typing')
  handleTyping(@ConnectedSocket() client: Socket, @MessageBody() data: { conversationId: string; isTyping: boolean }) {
    const userId = client.data.userId
    if (!userId) return

    client.to(`conversation:${data.conversationId}`).emit('userTyping', {
      userId,
      conversationId: data.conversationId,
      isTyping: data.isTyping,
    })
  }

  @SubscribeMessage('markAsRead')
  async handleMarkAsRead(@ConnectedSocket() client: Socket, @MessageBody() data: { conversationId: string }) {
    const userId = client.data.userId
    if (!userId) return { error: 'Not authenticated' }

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: data.conversationId },
      select: { participants: { select: { userId: true } } },
    })

    if (!conversation) {
      return { error: 'Conversation not found' }
    }

    const isParticipant = conversation.participants.some(p => p.userId === userId)
    if (!isParticipant) {
      return { error: 'Not a participant' }
    }

    await this.prisma.message.updateMany({
      where: {
        conversationId: data.conversationId,
        senderId: { not: userId },
        readAt: null,
      },
      data: { readAt: new Date() },
    })

    this.server.to(`conversation:${data.conversationId}`).emit('messagesRead', {
      conversationId: data.conversationId,
      readBy: userId,
    })

    return { success: true }
  }

  private emitUserStatus(userId: string, status: 'online' | 'offline') {
    this.server.emit('userStatus', { userId, status, timestamp: new Date() })
  }

  private sendToUser(userId: string, event: string, data: any) {
    const sockets = this.userSockets.get(userId)
    if (sockets) {
      for (const socketId of sockets) {
        this.server.to(socketId).emit(event, data)
      }
    }
  }

  isUserOnline(userId: string): boolean {
    return this.userSockets.has(userId)
  }

  getOnlineUsers(): string[] {
    return Array.from(this.userSockets.keys())
  }
}