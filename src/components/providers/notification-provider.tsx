'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { Notification } from '@/components/ui/notification'
import toast from 'react-hot-toast'
import { useSocket } from './socket-provider'

interface NotificationContextType {
  notifications: Notification[]
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void
  removeNotification: (id: string) => void
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  clearAll: () => void
  refreshNotifications: () => void
  unreadCount: number
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}

interface NotificationProviderProps {
  children: React.ReactNode
}

export function NotificationProvider({ children }: NotificationProviderProps) {
  const { 
    socket, 
    isConnected, 
    onMessageNotification, 
    offMessageNotification,
    onMessageReceived,
    offMessageReceived,
    onNotificationReceived,
    offNotificationReceived
  } = useSocket()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [totalUnreadCount, setTotalUnreadCount] = useState(0)

  // Load notifications from API on mount
  const fetchNotifications = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications')
      if (response.ok) {
        const data = await response.json()
        console.log('Raw notifications from API:', data.notifications)
        console.log('Unread message count:', data.unreadMessageCount)
        console.log('Total unread count:', data.totalUnreadCount)
        
        const notificationsWithDates = data.notifications.map((n: any) => ({
          id: n.id,
          type: n.type || 'message',
          title: n.title,
          message: n.message,
          status: n.data ? JSON.parse(n.data).status : undefined,
          orderId: n.data ? JSON.parse(n.data).orderId : undefined,
          timestamp: new Date(n.createdAt),
          read: n.read,
          actionUrl: n.data ? JSON.parse(n.data).actionUrl : undefined
        }))
        console.log('Mapped notifications:', notificationsWithDates)
        setNotifications(notificationsWithDates)
        
        // Store the total unread count for use in unreadCount calculation
        setTotalUnreadCount(data.totalUnreadCount || 0)
      }
    } catch (error) {
      console.error('Error fetching notifications:', error)
      // Fallback to localStorage if API fails
      const savedNotifications = localStorage.getItem('fishmart_notifications')
      if (savedNotifications) {
        try {
          const parsed = JSON.parse(savedNotifications)
          const notificationsWithDates = parsed.map((n: any) => ({
            ...n,
            timestamp: new Date(n.timestamp)
          }))
          setNotifications(notificationsWithDates)
        } catch (error) {
          console.error('Error loading notifications from localStorage:', error)
        }
      }
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  // Real-time notification handling
  useEffect(() => {
    if (!socket || !isConnected) return

    const handleMessageNotification = (data: any) => {
      console.log('Real-time message notification received:', data)
      const { message, conversationId, fromUserId } = data
      
      // Don't create duplicate notifications - they're already created in the API routes
      // Just show toast notification for real-time feedback
      toast.success(`New message from ${message.fromUser?.name || 'User'}`, {
        duration: 4000,
        position: 'top-right'
      })

      // Refresh notifications to get the latest from the database
      fetchNotifications()
    }

    const handleMessageReceived = (data: any) => {
      console.log('Real-time message received in notification provider:', data)
      // This is handled in the messages page, but we can also update notifications here if needed
    }

    const handleNotificationReceived = (data: any) => {
      console.log('Real-time notification received:', data)
      
      // Create notification from real-time data
      const notification: Notification = {
        id: data.id || `realtime_${Date.now()}`,
        type: data.type || 'general',
        title: data.title || 'New Notification',
        message: data.message || '',
        timestamp: new Date(data.timestamp || Date.now()),
        read: false,
        actionUrl: data.actionUrl,
        status: data.status,
        orderId: data.orderId
      }

      // Add to notifications
      setNotifications(prev => {
        // Check if notification already exists
        const exists = prev.some(n => n.id === notification.id)
        if (exists) return prev
        return [notification, ...prev]
      })

      // Show toast notification
      toast.success(notification.title, {
        duration: 4000,
        position: 'top-right'
      })

      // Update unread count
      setTotalUnreadCount(prev => prev + 1)
    }

    // Set up event listeners
    onMessageNotification(handleMessageNotification)
    onMessageReceived(handleMessageReceived)
    onNotificationReceived(handleNotificationReceived)

    // Cleanup
    return () => {
      offMessageNotification(handleMessageNotification)
      offMessageReceived(handleMessageReceived)
      offNotificationReceived(handleNotificationReceived)
    }
  }, [socket, isConnected, onMessageNotification, offMessageNotification, onMessageReceived, offMessageReceived, onNotificationReceived, offNotificationReceived])

  // Save notifications to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('fishmart_notifications', JSON.stringify(notifications))
  }, [notifications])

  const addNotification = useCallback((notificationData: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: Notification = {
      ...notificationData,
      id: `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      read: false
    }

    setNotifications(prev => [newNotification, ...prev])

    // Show toast notification for immediate feedback
    toast.success(notificationData.message, {
      duration: 4000,
      icon: '🔔',
    })

    // Auto-remove old notifications (keep only last 50)
    if (notifications.length >= 50) {
      setNotifications(prev => prev.slice(0, 50))
    }
  }, [notifications.length])

  const markAsRead = useCallback(async (id: string) => {
    // Update local state immediately for better UX
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    )
    
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: id })
      })
    } catch (error) {
      console.error('Error marking notification as read:', error)
      // Revert local state if API call fails
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, read: false } : n)
      )
    }
  }, [])

  const markAllAsRead = useCallback(async () => {
    // Update local state immediately
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllAsRead: true })
      })
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
    }
  }, [])

  const clearAll = useCallback(() => {
    setNotifications([])
  }, [])

  const removeNotification = useCallback(async (id: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: id })
      })
    } catch (error) {
      console.error('Error deleting notification:', error)
    }
    
    setNotifications(prev => prev.filter(n => n.id !== id))
  }, [])

  // Calculate unread count from both notifications and unread messages
  const unreadCount = useMemo(() => {
    // Calculate unread count from local notifications state
    const localUnreadCount = notifications.filter(n => !n.read).length
    return localUnreadCount
  }, [notifications])

  const value: NotificationContextType = {
    notifications,
    addNotification,
    removeNotification,
    markAsRead,
    markAllAsRead,
    clearAll,
    refreshNotifications: fetchNotifications,
    unreadCount
  }

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}

// Helper functions for common notification types
export const createOrderStatusNotification = (
  orderId: string,
  status: string,
  productName: string,
  supplierName: string
) => {
  const statusMessages = {
    'REQUESTED': `Your order for ${productName} has been requested and is awaiting supplier confirmation.`,
    'ACCEPTED': `Great news! Your order for ${productName} has been accepted by ${supplierName}.`,
    'READY': `Your order for ${productName} is ready for pickup/delivery from ${supplierName}!`,
    'IN_TRANSIT': `Your order for ${productName} is on its way! Track your delivery.`,
    'COMPLETED': `Your order for ${productName} has been completed successfully. Thank you for choosing ${supplierName}!`,
    'CANCELED': `Your order for ${productName} has been canceled. Please contact ${supplierName} for more information.`
  }

  const statusTitles = {
    'REQUESTED': 'Order Requested',
    'ACCEPTED': 'Order Accepted',
    'READY': 'Order Ready',
    'IN_TRANSIT': 'Order In Transit',
    'COMPLETED': 'Order Completed',
    'CANCELED': 'Order Canceled'
  }

  return {
    type: 'order_status' as const,
    title: statusTitles[status as keyof typeof statusTitles] || 'Order Status Update',
    message: statusMessages[status as keyof typeof statusMessages] || `Your order status has been updated to ${status}.`,
    status,
    orderId,
    actionUrl: `/orders/${orderId}`
  }
}

export const createMessageNotification = (
  supplierName: string,
  messagePreview: string
) => ({
  type: 'message' as const,
  title: `New Message from ${supplierName}`,
  message: messagePreview.length > 100 ? `${messagePreview.substring(0, 100)}...` : messagePreview,
  actionUrl: `/messages?supplier=${supplierName}`
})

export const createConfirmationNotification = (
  orderId: string,
  productName: string
) => ({
  type: 'confirmation' as const,
  title: 'Order Confirmation Required',
  message: `Please confirm your order details for ${productName}. Click to review and confirm.`,
  orderId,
  actionUrl: `/messages?order=${orderId}`
})

// Supplier-specific notification functions
export const createSupplierOrderNotification = (
  orderId: string,
  status: string,
  productName: string,
  buyerName: string,
  quantity: number
) => {
  const statusMessages = {
    'REQUESTED': `New order request: ${buyerName} wants ${quantity}kg of ${productName}. Please review and accept.`,
    'ACCEPTED': `Order accepted: You've confirmed the order for ${productName} from ${buyerName}.`,
    'READY': `Order ready: ${productName} order for ${buyerName} is ready for pickup/delivery.`,
    'COMPLETED': `Order completed: ${productName} order from ${buyerName} has been successfully completed.`,
    'CANCELED': `Order canceled: ${productName} order from ${buyerName} has been canceled.`
  }

  const statusTitles = {
    'REQUESTED': 'New Order Request',
    'ACCEPTED': 'Order Accepted',
    'READY': 'Order Ready',
    'COMPLETED': 'Order Completed',
    'CANCELED': 'Order Canceled'
  }

  return {
    type: 'supplier_order' as const,
    title: statusTitles[status as keyof typeof statusTitles] || 'Order Update',
    message: statusMessages[status as keyof typeof statusMessages] || `Order status updated to ${status}.`,
    status,
    orderId,
    actionUrl: `/supplier/orders/${orderId}`
  }
}

export const createSupplierMessageNotification = (
  buyerName: string,
  messagePreview: string
) => ({
  type: 'supplier_message' as const,
  title: `New Message from ${buyerName}`,
  message: messagePreview.length > 100 ? `${messagePreview.substring(0, 100)}...` : messagePreview,
  actionUrl: `/supplier/messages?buyer=${buyerName}`
})

export const createListingStatusNotification = (
  listingId: string,
  productName: string,
  status: string
) => {
  const statusMessages = {
    'LOW_STOCK': `Low stock alert: Your ${productName} listing is running low on inventory.`,
    'SOLD_OUT': `Sold out: Your ${productName} listing is now out of stock.`,
    'EXPIRED': `Expired: Your ${productName} listing has expired and needs to be renewed.`
  }

  const statusTitles = {
    'LOW_STOCK': 'Low Stock Alert',
    'SOLD_OUT': 'Sold Out',
    'EXPIRED': 'Listing Expired'
  }

  return {
    type: 'listing_status' as const,
    title: statusTitles[status as keyof typeof statusTitles] || 'Listing Update',
    message: statusMessages[status as keyof typeof statusMessages] || `Your ${productName} listing status has been updated.`,
    status,
    listingId,
    actionUrl: `/supplier/listings/${listingId}`
  }
}