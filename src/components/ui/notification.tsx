'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { X, Bell, CheckCircle, Clock, AlertCircle, Package, Truck } from 'lucide-react'
import { Badge } from './badge'
import { Button } from './button'

export interface Notification {
  id: string
  type: 'order_status' | 'message' | 'system' | 'confirmation'
  title: string
  message: string
  status?: string
  orderId?: string
  timestamp: Date
  read: boolean
  actionUrl?: string
}

interface NotificationProps {
  notification: Notification
  onDismiss: (id: string) => void
  onMarkAsRead: (id: string) => void
}

export function NotificationItem({ notification, onDismiss, onMarkAsRead }: NotificationProps) {
  const [isVisible, setIsVisible] = useState(true)
  const router = useRouter()
  const { data: session } = useSession()

  const handleDismiss = () => {
    setIsVisible(false)
    setTimeout(() => onDismiss(notification.id), 300)
  }

  const handleMarkAsRead = () => {
    onMarkAsRead(notification.id)
  }

  const handleViewDetails = () => {
    // Mark notification as read first
    if (!notification.read) {
      onMarkAsRead(notification.id)
    }

    // Navigate based on notification type and user role
    if (notification.type === 'message') {
      // For message notifications, navigate to messages page
      if (session?.user?.role === 'SUPPLIER') {
        // For suppliers, go to supplier messages page
        if (notification.actionUrl && notification.actionUrl.includes('supplierId=')) {
          // Extract supplier ID from actionUrl if available
          const url = new URL(notification.actionUrl, window.location.origin)
          const supplierId = url.searchParams.get('supplierId')
          if (supplierId) {
            router.push(`/supplier/messages?supplier=${supplierId}`)
          } else {
            router.push('/supplier/messages')
          }
        } else {
          router.push('/supplier/messages')
        }
      } else if (session?.user?.role === 'BUYER') {
        // For buyers, go to buyer messages page (if it exists) or general messages
        if (notification.actionUrl && notification.actionUrl.includes('buyerId=')) {
          // Extract buyer ID from actionUrl if available
          const url = new URL(notification.actionUrl, window.location.origin)
          const buyerId = url.searchParams.get('buyerId')
          if (buyerId) {
            router.push(`/messages?buyer=${buyerId}`)
          } else {
            router.push('/messages')
          }
        } else {
          router.push('/messages')
        }
      }
    } else if (notification.actionUrl) {
      // For other notification types, use the actionUrl
      router.push(notification.actionUrl)
    }
  }

  const getStatusIcon = (type: string, status?: string) => {
    switch (type) {
      case 'order_status':
        switch (status) {
          case 'REQUESTED':
            return <Clock className="h-5 w-5 text-yellow-500" />
          case 'ACCEPTED':
            return <CheckCircle className="h-5 w-5 text-blue-500" />
          case 'READY':
            return <Package className="h-5 w-5 text-green-500" />
          case 'IN_TRANSIT':
            return <Truck className="h-5 w-5 text-purple-500" />
          case 'COMPLETED':
            return <CheckCircle className="h-5 w-5 text-green-500" />
          case 'CANCELED':
            return <AlertCircle className="h-5 w-5 text-red-500" />
          default:
            return <Bell className="h-5 w-5 text-gray-500" />
        }
      case 'message':
        return <Bell className="h-5 w-5 text-blue-500" />
      case 'confirmation':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      default:
        return <Bell className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusBadge = (status?: string) => {
    if (!status) return null
    
    const statusColors = {
      'REQUESTED': 'bg-yellow-100 text-yellow-800',
      'ACCEPTED': 'bg-blue-100 text-blue-800',
      'READY': 'bg-green-100 text-green-800',
      'IN_TRANSIT': 'bg-purple-100 text-purple-800',
      'COMPLETED': 'bg-green-100 text-green-800',
      'CANCELED': 'bg-red-100 text-red-800'
    }

    return (
      <Badge variant="secondary" className={statusColors[status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'}>
        {status}
      </Badge>
    )
  }

  const formatTime = (timestamp: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - timestamp.getTime()
    const diffMinutes = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffMinutes < 1) return 'Just now'
    if (diffMinutes < 60) return `${diffMinutes}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return timestamp.toLocaleDateString()
  }

  if (!isVisible) return null

  return (
    <div className={`bg-white border border-gray-200 rounded-lg shadow-sm p-4 transition-all duration-300 ${
      notification.read ? 'opacity-75' : 'opacity-100'
    }`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 flex-1">
          <div className="flex-shrink-0 mt-1">
            {getStatusIcon(notification.type, notification.status)}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-1">
              <h4 className="text-sm font-medium text-gray-900">{notification.title}</h4>
              {getStatusBadge(notification.status)}
            </div>
            
            <p className="text-sm text-gray-600 mb-2">{notification.message}</p>
            
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">{formatTime(notification.timestamp)}</span>
              
              <div className="flex items-center space-x-2">
                {!notification.read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleMarkAsRead}
                    className="text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                  >
                    Mark as read
                  </Button>
                )}
                
                {(notification.actionUrl || notification.type === 'message') && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleViewDetails}
                    className="text-xs"
                  >
                    View Details
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDismiss}
          className="text-gray-400 hover:text-gray-600 hover:bg-gray-50 ml-2"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

interface NotificationListProps {
  notifications: Notification[]
  onDismiss: (id: string) => void
  onMarkAsRead: (id: string) => void
  onMarkAllAsRead: () => void
  onClearAll: () => void
}

export function NotificationList({ notifications, onDismiss, onMarkAsRead, onMarkAllAsRead, onClearAll }: NotificationListProps) {
  const unreadCount = notifications.filter(n => !n.read).length

  if (notifications.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Bell className="h-12 w-12 mx-auto mb-3 text-gray-300" />
        <p className="text-sm font-medium">No notifications</p>
        <p className="text-xs">You're all caught up!</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
          {unreadCount > 0 && (
            <Badge variant="default" className="bg-blue-600">
              {unreadCount}
            </Badge>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onMarkAllAsRead}
              className="text-xs"
            >
              Mark all as read
            </Button>
          )}
          
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearAll}
            className="text-xs text-gray-600 hover:text-gray-800"
          >
            Clear all
          </Button>
        </div>
      </div>
      
      <div className="space-y-3">
        {notifications.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onDismiss={onDismiss}
            onMarkAsRead={onMarkAsRead}
          />
        ))}
      </div>
    </div>
  )
}
