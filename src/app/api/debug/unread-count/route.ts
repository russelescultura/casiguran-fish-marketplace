import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const buyerId = searchParams.get('buyerId')
    const supplierId = searchParams.get('supplierId')

    if (!buyerId || !supplierId) {
      return NextResponse.json({ error: 'Missing buyerId or supplierId' }, { status: 400 })
    }

    // Get all messages between buyer and supplier
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { fromUserId: buyerId, toUserId: supplierId },
          { fromUserId: supplierId, toUserId: buyerId }
        ]
      },
      orderBy: { createdAt: 'desc' },
      include: {
        fromUser: {
          select: { name: true, role: true }
        },
        toUser: {
          select: { name: true, role: true }
        }
      }
    })

    // Count unread messages from buyer to supplier
    const unreadCount = await prisma.message.count({
      where: {
        fromUserId: buyerId,
        toUserId: supplierId,
        read: false
      }
    })

    // Get notifications for this conversation
    const notifications = await prisma.notification.findMany({
      where: {
        userId: supplierId,
        type: 'message',
        data: {
          contains: buyerId
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      buyerId,
      supplierId,
      totalMessages: messages.length,
      unreadMessages: unreadCount,
      notificationCount: notifications.length,
      messages: messages.map((m: {
        id: string
        content: string
        read: boolean
        createdAt: Date
        fromUser: { name: string | null, role: string }
        toUser: { name: string | null, role: string }
      }) => ({
        id: m.id,
        from: m.fromUser.name,
        to: m.toUser.name,
        content: m.content,
        read: m.read,
        createdAt: m.createdAt
      })),
        notifications: notifications.map((n: { id: string; title: string | null; read: boolean; createdAt: Date }) => ({
        id: n.id,
        title: n.title,
        read: n.read,
        createdAt: n.createdAt
      }))
    })
  } catch (error) {
    console.error('Error debugging unread count:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
