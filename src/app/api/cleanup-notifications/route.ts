import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/cleanup-notifications - Clean up duplicate notifications
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get all notifications for the user
    const notifications = await prisma.notification.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' }
    })
    type MinimalNotification = { id: string; data: string | null; createdAt: Date }

    // Group notifications by messageId to find duplicates
    const messageNotifications = notifications.filter((n: MinimalNotification) => {
      try {
        if (!n.data) return false
        const data = JSON.parse(n.data)
        return data.messageId
      } catch {
        return false
      }
    })

    const groupedByMessage = new Map<string, MinimalNotification[]>()
    messageNotifications.forEach((notification: MinimalNotification) => {
      try {
        if (!notification.data) return
        const data = JSON.parse(notification.data)
        const messageId = data.messageId
        if (!groupedByMessage.has(messageId)) {
          groupedByMessage.set(messageId, [])
        }
        groupedByMessage.get(messageId)!.push(notification)
      } catch (error) {
        console.error('Error parsing notification data:', error)
      }
    })

    // Find duplicates (more than one notification for the same message)
    const duplicates: MinimalNotification[] = []
    groupedByMessage.forEach((notifs: MinimalNotification[], messageId: string) => {
      if (notifs.length > 1) {
        // Keep the first (most recent) notification, mark others for deletion
        const sorted = notifs.sort((a: MinimalNotification, b: MinimalNotification) => b.createdAt.getTime() - a.createdAt.getTime())
        duplicates.push(...sorted.slice(1)) // All except the first one
      }
    })

    // Delete duplicate notifications
    let deletedCount = 0
    if (duplicates.length > 0) {
      const deleteResult = await prisma.notification.deleteMany({
        where: {
          id: {
            in: duplicates.map((n: MinimalNotification) => n.id)
          }
        }
      })
      deletedCount = deleteResult.count
    }

    return NextResponse.json({
      success: true,
      message: `Cleaned up ${deletedCount} duplicate notifications`,
      duplicatesFound: duplicates.length,
      deletedCount: deletedCount
    })
  } catch (error) {
    console.error('Error cleaning up notifications:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
