import { socketServer } from './socket-server'

export interface RealtimeNotification {
  id?: string
  type: 'message' | 'order' | 'system' | 'general'
  title: string
  message: string
  userId?: string
  timestamp?: Date
  actionUrl?: string
  status?: string
  orderId?: string
  data?: any
}

export class RealtimeNotificationService {
  /**
   * Send a notification to a specific user
   */
  static async sendToUser(userId: string, notification: RealtimeNotification) {
    try {
      const notificationData = {
        id: notification.id || `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        timestamp: notification.timestamp || new Date(),
        actionUrl: notification.actionUrl,
        status: notification.status,
        orderId: notification.orderId,
        data: notification.data
      }

      socketServer.sendNotification(userId, notificationData)
      console.log(`Real-time notification sent to user ${userId}:`, notificationData)
      return notificationData
    } catch (error) {
      console.error('Error sending real-time notification:', error)
      throw error
    }
  }

  /**
   * Send a notification to all connected users
   */
  static async sendBroadcast(notification: RealtimeNotification) {
    try {
      const notificationData = {
        id: notification.id || `broadcast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        timestamp: notification.timestamp || new Date(),
        actionUrl: notification.actionUrl,
        status: notification.status,
        orderId: notification.orderId,
        data: notification.data
      }

      // Broadcast to all connected users
      socketServer.getIO()?.emit('notification_received', notificationData)
      console.log('Broadcast notification sent:', notificationData)
      return notificationData
    } catch (error) {
      console.error('Error sending broadcast notification:', error)
      throw error
    }
  }

  /**
   * Send a message notification (convenience method)
   */
  static async sendMessageNotification(
    toUserId: string, 
    fromUserId: string, 
    fromUserName: string, 
    messageContent: string,
    conversationId: string
  ) {
    return this.sendToUser(toUserId, {
      type: 'message',
      title: `New Message from ${fromUserName}`,
      message: messageContent.length > 100 ? `${messageContent.substring(0, 100)}...` : messageContent,
      actionUrl: `/messages?supplier=${fromUserId}`,
      data: {
        conversationId,
        fromUserId,
        fromUserName,
        messageContent
      }
    })
  }

  /**
   * Send an order notification (convenience method)
   */
  static async sendOrderNotification(
    userId: string,
    orderId: string,
    title: string,
    message: string,
    status?: string
  ) {
    return this.sendToUser(userId, {
      type: 'order',
      title,
      message,
      orderId,
      status,
      actionUrl: `/orders/${orderId}`
    })
  }

  /**
   * Send a system notification (convenience method)
   */
  static async sendSystemNotification(
    userId: string,
    title: string,
    message: string,
    actionUrl?: string
  ) {
    return this.sendToUser(userId, {
      type: 'system',
      title,
      message,
      actionUrl
    })
  }
}

export default RealtimeNotificationService

