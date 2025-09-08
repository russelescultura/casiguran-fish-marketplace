import { Server as NetServer } from 'http'
import { Server as SocketIOServer } from 'socket.io'

export class SocketManager {
  private static instance: SocketManager
  private io: SocketIOServer | null = null
  private connectedUsers: Map<string, string> = new Map() // userId -> socketId

  private constructor() {}

  public static getInstance(): SocketManager {
    if (!SocketManager.instance) {
      SocketManager.instance = new SocketManager()
    }
    return SocketManager.instance
  }

  public initialize(server: NetServer): SocketIOServer {
    if (this.io) {
      return this.io
    }

    this.io = new SocketIOServer(server, {
      path: '/api/socketio',
      cors: {
        origin: process.env.NODE_ENV === 'production' 
          ? process.env.NEXTAUTH_URL 
          : 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true,
      },
    })

    this.io.on('connection', (socket) => {
      console.log('New client connected:', socket.id)

      // Handle user authentication and room joining
      socket.on('join', (data: { userId: string, role: string }) => {
        const { userId, role } = data
        console.log(`User ${userId} (${role}) joined with socket ${socket.id}`)
        
        // Store user connection
        this.connectedUsers.set(userId, socket.id)
        
        // Join user to their personal room
        socket.join(`user_${userId}`)
        
        // Join user to role-based room
        socket.join(`${role.toLowerCase()}_room`)
        
        // Notify about connection status
        socket.emit('connected', { userId, role })
      })

      // Handle joining a conversation room
      socket.on('join_conversation', (data: { conversationId: string, userId: string }) => {
        const { conversationId, userId } = data
        console.log(`User ${userId} joined conversation ${conversationId}`)
        socket.join(`conversation_${conversationId}`)
      })

      // Handle leaving a conversation room
      socket.on('leave_conversation', (data: { conversationId: string, userId: string }) => {
        const { conversationId, userId } = data
        console.log(`User ${userId} left conversation ${conversationId}`)
        socket.leave(`conversation_${conversationId}`)
      })

      // Handle typing indicators
      socket.on('typing_start', (data: { conversationId: string, userId: string, userName: string }) => {
        const { conversationId, userId, userName } = data
        socket.to(`conversation_${conversationId}`).emit('user_typing', {
          userId,
          userName,
          isTyping: true
        })
      })

      socket.on('typing_stop', (data: { conversationId: string, userId: string, userName: string }) => {
        const { conversationId, userId, userName } = data
        socket.to(`conversation_${conversationId}`).emit('user_typing', {
          userId,
          userName,
          isTyping: false
        })
      })

      // Handle new message
      socket.on('new_message', (data: { 
        conversationId: string, 
        message: any, 
        fromUserId: string, 
        toUserId: string 
      }) => {
        const { conversationId, message, fromUserId, toUserId } = data
        console.log(`New message in conversation ${conversationId} from ${fromUserId} to ${toUserId}`)
        
        // Broadcast to conversation room
        socket.to(`conversation_${conversationId}`).emit('message_received', {
          message,
          conversationId,
          fromUserId,
          toUserId
        })

        // Send direct notification to recipient if they're online
        const recipientSocketId = this.connectedUsers.get(toUserId)
        if (recipientSocketId) {
          this.io?.to(recipientSocketId).emit('message_notification', {
            message,
            conversationId,
            fromUserId,
            toUserId
          })
        }
      })

      // Handle message read status
      socket.on('mark_message_read', (data: { 
        conversationId: string, 
        messageId: string, 
        userId: string 
      }) => {
        const { conversationId, messageId, userId } = data
        console.log(`Message ${messageId} marked as read by ${userId}`)
        
        // Notify other participants in the conversation
        socket.to(`conversation_${conversationId}`).emit('message_read', {
          messageId,
          userId,
          conversationId
        })
      })

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id)
        
              // Remove user from connected users
      for (const [userId, socketId] of Array.from(this.connectedUsers.entries())) {
        if (socketId === socket.id) {
          this.connectedUsers.delete(userId)
          break
        }
      }
      })
    })

    return this.io
  }

  public getIO(): SocketIOServer | null {
    return this.io
  }

  public isUserOnline(userId: string): boolean {
    return this.connectedUsers.has(userId)
  }

  public getConnectedUsers(): Map<string, string> {
    return this.connectedUsers
  }

  public sendNotification(userId: string, notification: any) {
    if (!this.io) return

    const socketId = this.connectedUsers.get(userId)
    if (socketId) {
      this.io.to(socketId).emit('notification_received', notification)
      console.log(`Notification sent to user ${userId}:`, notification)
    } else {
      console.log(`User ${userId} is not connected, notification not sent`)
    }
  }

  public sendBroadcastNotification(notification: any) {
    if (!this.io) return

    this.io.emit('notification_received', notification)
    console.log('Broadcast notification sent:', notification)
  }
}

export const socketManager = SocketManager.getInstance()
