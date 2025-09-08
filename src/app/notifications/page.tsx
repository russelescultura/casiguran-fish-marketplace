'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Bell, Filter, CheckCircle, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useNotifications } from '@/components/providers/notification-provider'
import { NotificationList } from '@/components/ui/notification'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

export default function NotificationsPage() {
  const { data: session } = useSession()
  const { notifications, removeNotification, markAsRead, markAllAsRead, clearAll } = useNotifications()
  const [filter, setFilter] = useState<'all' | 'unread' | 'order_status' | 'message'>('all')

  if (!session?.user) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
                  <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="px-3 sm:px-4 lg:px-6">
              <div className="max-w-7xl mx-auto w-full">
                <div className="text-center py-12">
                  <p className="text-gray-600">Please sign in to view notifications</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  const filteredNotifications = notifications.filter(notification => {
    switch (filter) {
      case 'unread':
        return !notification.read
      case 'order_status':
        return notification.type === 'order_status'
      case 'message':
        return notification.type === 'message'
      default:
        return true
    }
  })

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <SidebarProvider>
      <FishMartSidebar variant="inset" />
      <SidebarInset>
        <FishMartHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="px-3 sm:px-4 lg:px-6">
              <div className="max-w-7xl mx-auto w-full">
                <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="mb-4 sm:mb-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Notifications</h1>
                    <p className="text-sm text-gray-600 mt-1 sm:text-base sm:mt-2">
                      Stay updated with your orders, messages, and system updates
                    </p>
                  </div>
                  
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:space-x-2">
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs sm:text-sm w-fit">
                      {unreadCount} unread
                    </Badge>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={markAllAsRead}
                        disabled={unreadCount === 0}
                        className="text-xs sm:text-sm h-8 sm:h-9"
                      >
                        <CheckCircle className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Mark All Read</span>
                        <span className="sm:hidden">Mark Read</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearAll}
                        disabled={notifications.length === 0}
                        className="text-xs sm:text-sm h-8 sm:h-9"
                      >
                        <XCircle className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Clear All</span>
                        <span className="sm:hidden">Clear</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg overflow-x-auto">
                {[
                  { key: 'all', label: 'All', count: notifications.length },
                  { key: 'unread', label: 'Unread', count: unreadCount },
                  { key: 'order_status', label: 'Orders', count: notifications.filter(n => n.type === 'order_status').length },
                  { key: 'message', label: 'Messages', count: notifications.filter(n => n.type === 'message').length }
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setFilter(tab.key as 'all' | 'unread' | 'order_status' | 'message')}
                    className={`flex-1 flex items-center justify-center px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap min-w-0 ${
                      filter === tab.key
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <span className="truncate">{tab.label}</span>
                    {tab.count > 0 && (
                      <Badge variant="secondary" className="ml-1 sm:ml-2 text-xs flex-shrink-0">
                        {tab.count}
                      </Badge>
                    )}
                  </button>
                ))}
              </div>

              {/* Notifications List */}
              <Card>
                <CardContent className="p-4 sm:p-6">
                  {filteredNotifications.length === 0 ? (
                    <div className="text-center py-8 sm:py-12">
                      <Bell className="h-8 w-8 sm:h-12 sm:w-12 text-gray-300 mx-auto mb-3 sm:mb-4" />
                      <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No notifications</h3>
                      <p className="text-sm sm:text-base text-gray-500">
                        {filter === 'all'
                          ? 'You\'ll see notifications here when you have orders, messages, or updates.'
                          : `You don't have any ${filter} notifications at the moment.`
                        }
                      </p>
                    </div>
                  ) : (
                    <NotificationList
                      notifications={filteredNotifications}
                      onDismiss={removeNotification}
                      onMarkAsRead={markAsRead}
                      onMarkAllAsRead={markAllAsRead}
                      onClearAll={clearAll}
                    />
                  )}
                </CardContent>
              </Card>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}