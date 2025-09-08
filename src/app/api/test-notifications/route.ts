import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/test-notifications - Test notification system
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user's notifications
    const notifications = await prisma.notification.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 10
    })

    // Get unread message count
    const unreadMessageCount = await prisma.message.count({
      where: {
        toUserId: session.user.id,
        read: false
      }
    })

    // Get unread notification count
    const unreadNotificationCount = notifications.filter((n: any) => !n.read).length

    return NextResponse.json({
      success: true,
      user: {
        id: session.user.id,
        name: session.user.name,
        role: session.user.role
      },
      notifications: {
        total: notifications.length,
        unread: unreadNotificationCount,
        list: notifications
      },
      messages: {
        unread: unreadMessageCount
      },
      totalUnread: unreadNotificationCount + unreadMessageCount
    })
  } catch (error) {
    console.error('Error testing notifications:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/test-notifications - Create a test notification
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { message } = await request.json()

    const notification = await prisma.notification.create({
      data: {
        userId: session.user.id,
        type: 'message',
        title: 'Test Notification',
        message: message || 'This is a test notification to verify the system is working.',
        data: JSON.stringify({
          actionUrl: '/messages',
          fromUserName: 'System'
        })
      }
    })

    return NextResponse.json({
      success: true,
      notification: notification,
      message: 'Test notification created successfully'
    })
  } catch (error) {
    console.error('Error creating test notification:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
