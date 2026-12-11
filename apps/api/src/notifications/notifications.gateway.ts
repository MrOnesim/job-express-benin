import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets'
import { Server, Socket } from 'socket.io'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { Logger } from '@nestjs/common'

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/notifications',
})
export class NotificationsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server

  private logger = new Logger(NotificationsGateway.name)
  private userSockets: Map<string, Set<string>> = new Map()

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService
  ) {}

  afterInit(server: Server) {
    this.logger.log('Notifications gateway initialized')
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

      client.data.userId = payload.sub

      if (!this.userSockets.has(payload.sub)) {
        this.userSockets.set(payload.sub, new Set())
      }
      this.userSockets.get(payload.sub)!.add(client.id)

      this.logger.log(`Notification client connected: ${client.id} (User: ${payload.sub})`)
    } catch (error) {
      this.logger.error(`Connection error for ${client.id}: ${error.message}`)
      client.disconnect()
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.userId
    if (userId) {
      const userSocketSet = this.userSockets.get(userId)
      if (userSocketSet) {
        userSocketSet.delete(client.id)
        if (userSocketSet.size === 0) {
          this.userSockets.delete(userId)
        }
      }
    }
    this.logger.log(`Notification client disconnected: ${client.id}`)
  }

  @SubscribeMessage('subscribe')
  handleSubscribe(@ConnectedSocket() client: Socket) {
    return { success: true }
  }

  sendNotification(userId: string, notification: any) {
    const sockets = this.userSockets.get(userId)
    if (sockets) {
      for (const socketId of sockets) {
        this.server.to(socketId).emit('notification', notification)
      }
    }
  }

  sendToAll(notification: any) {
    this.server.emit('notification', notification)
  }

  isUserOnline(userId: string): boolean {
    return this.userSockets.has(userId)
  }

  getOnlineUsers(): string[] {
    return Array.from(this.userSockets.keys())
  }
}