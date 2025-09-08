import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import RealtimeNotificationService from '@/lib/realtime-notifications'

// GET /api/supplier/messages - Get all conversations for the supplier
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get supplier profile
    const supplier = await prisma.supplier.findUnique({
      where: { userId: session.user.id }
    })

    if (!supplier) {
      return NextResponse.json({ error: 'Supplier profile not found' }, { status: 404 })
    }

    // Get all unique buyer IDs from messages
    const sentMessages = await prisma.message.findMany({
      where: { fromUserId: session.user.id },
      select: { toUserId: true }
    })

    const receivedMessages = await prisma.message.findMany({
      where: { toUserId: session.user.id },
      select: { fromUserId: true }
    })

    // Combine and get unique buyer IDs
    const allBuyerIds = [
      ...sentMessages.map((m: any) => m.toUserId),
      ...receivedMessages.map((m: any) => m.fromUserId)
    ]
    const uniqueBuyerIds = Array.from(new Set(allBuyerIds))

    if (uniqueBuyerIds.length === 0) {
      return NextResponse.json({ conversations: [] })
    }

    // Get conversation data for each buyer
    const conversationData = await Promise.all(
      uniqueBuyerIds.map(async (buyerId) => {
        const buyer = await prisma.user.findUnique({
          where: { id: buyerId },
          include: {
            buyer: true
          }
        })

        if (!buyer || buyer.role !== 'BUYER') return null

        // Get last message
        const lastMessage = await prisma.message.findFirst({
          where: {
            OR: [
              { fromUserId: session.user.id, toUserId: buyerId },
              { fromUserId: buyerId, toUserId: session.user.id }
            ]
          },
          orderBy: { createdAt: 'desc' }
        })

        // Count unread messages
        const unreadCount = await prisma.message.count({
          where: {
            fromUserId: buyerId,
            toUserId: session.user.id,
            read: false
          }
        })

        return {
          id: buyerId,
          participant: {
            name: buyer.name || 'Unknown',
            businessName: buyer.buyer?.businessName || 'Individual Buyer',
            role: 'BUYER',
            avatar: buyer.image
          },
          lastMessage: lastMessage?.content || 'No messages yet',
          lastMessageTime: lastMessage?.createdAt || new Date(),
          unreadCount
        }
      })
    )

    const validConversations = conversationData
      .filter((conv): conv is NonNullable<typeof conv> => conv !== null)
      .sort((a, b) => new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime())

    return NextResponse.json({ conversations: validConversations })
  } catch (error) {
    console.error('Error fetching conversations:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/supplier/messages - Send a new message
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { toUserId, content, orderId } = body

    if (!toUserId || !content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Verify the recipient exists and is a buyer
    const recipient = await prisma.user.findUnique({
      where: { id: toUserId }
    })

    if (!recipient || recipient.role !== 'BUYER') {
      return NextResponse.json({ error: 'Invalid recipient' }, { status: 400 })
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        fromUserId: session.user.id,
        toUserId,
        content,
        orderId: orderId || null,
        read: false
      },
      include: {
        fromUser: {
          select: {
            name: true,
            businessName: true,
            image: true
          }
        },
        toUser: {
          select: {
            name: true,
            image: true
          }
        }
      }
    })

    // Create notification for buyer
    try {
      console.log('Creating notification for buyer:', toUserId)
      const notification = await prisma.notification.create({
        data: {
          userId: toUserId,
          type: 'message',
          title: `New Message from ${message.fromUser.businessName || message.fromUser.name}`,
          message: content.length > 100 ? `${content.substring(0, 100)}...` : content,
          data: JSON.stringify({
            messageId: message.id,
            fromUserId: session.user.id,
            fromUserName: message.fromUser.businessName || message.fromUser.name,
            actionUrl: `/messages?supplier=${session.user.id}`
          })
        }
      })
      console.log('Notification created successfully for buyer:', notification)

      // Send real-time notification
      try {
        await RealtimeNotificationService.sendMessageNotification(
          toUserId,
          session.user.id,
          message.fromUser.businessName || message.fromUser.name || 'Supplier',
          content,
          session.user.id // Using supplier ID as conversation ID
        )
        console.log('Real-time notification sent to buyer')
      } catch (realtimeError) {
        console.error('Error sending real-time notification:', realtimeError)
        // Don't fail the message send if real-time notification fails
      }
    } catch (error) {
      console.error('Error creating notification for buyer:', error)
      // Don't fail the message send if notification creation fails
    }

    return NextResponse.json({ message }, { status: 201 })
  } catch (error) {
    console.error('Error sending message:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
