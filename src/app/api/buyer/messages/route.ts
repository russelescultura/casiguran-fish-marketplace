import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import RealtimeNotificationService from '@/lib/realtime-notifications'

// GET /api/buyer/messages - Get buyer conversations with suppliers
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is a buyer
    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Access denied. Buyer role required.' }, { status: 403 })
    }

    const buyerId = session.user.id

    // Get all messages where this buyer is involved
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { fromUserId: buyerId },
          { toUserId: buyerId }
        ]
      },
      include: {
        fromUser: {
          select: {
            id: true,
            name: true,
            businessName: true,
            role: true,
            image: true
          }
        },
        toUser: {
          select: {
            id: true,
            name: true,
            businessName: true,
            role: true,
            image: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Group messages by conversation (supplier)
    const conversationsMap = new Map<string, any>()

    messages.forEach((message: {
      id: string
      fromUserId: string
      toUserId: string
      content: string
      createdAt: Date
      read: boolean
      fromUser: { id: string, name?: string | null, businessName?: string | null, role: string, image?: string | null }
      toUser: { id: string, name?: string | null, businessName?: string | null, role: string, image?: string | null }
    }) => {
      // Determine the supplier (other party in conversation)
      const supplier = message.fromUserId === buyerId ? message.toUser : message.fromUser
      const isFromBuyer = message.fromUserId === buyerId

      if (supplier && supplier.role === 'SUPPLIER') {
        const supplierId = supplier.id
        
        if (!conversationsMap.has(supplierId)) {
          conversationsMap.set(supplierId, {
            id: supplierId,
            participant: {
              name: supplier.name || 'Unknown Supplier',
              businessName: supplier.businessName || 'Individual Supplier',
              role: 'SUPPLIER',
              avatar: supplier.image
            },
            lastMessage: message.content,
            lastMessageTime: message.createdAt.toISOString(),
            unreadCount: isFromBuyer ? 0 : (message.read ? 0 : 1),
            messages: []
          })
        }

        const conversation = conversationsMap.get(supplierId)
        
        // Add message to conversation
        conversation.messages.push({
          id: message.id,
          senderId: isFromBuyer ? 'buyer' : 'supplier',
          text: message.content,
          timestamp: message.createdAt.toISOString(),
          isRead: message.read
        })

        // Update last message if this is more recent
        if (message.createdAt > new Date(conversation.lastMessageTime)) {
          conversation.lastMessage = message.content
          conversation.lastMessageTime = message.createdAt.toISOString()
          conversation.unreadCount = isFromBuyer ? 0 : (message.read ? 0 : 1)
        }

        // Update unread count
        if (!isFromBuyer && !message.read) {
          conversation.unreadCount += 1
        }
      }
    })

    // Convert map to array and sort by last message time
    const conversations = Array.from(conversationsMap.values())
      .sort((a, b) => new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime())

    return NextResponse.json({
      success: true,
      conversations: conversations
    })
  } catch (error) {
    console.error('Error fetching buyer messages:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/buyer/messages - Send a message from buyer to supplier
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Access denied. Buyer role required.' }, { status: 403 })
    }

    const { toUserId, content } = await request.json()

    if (!toUserId || !content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Verify the recipient is a supplier
    const recipient = await prisma.user.findUnique({
      where: { id: toUserId },
      select: { role: true, name: true, businessName: true }
    })

    if (!recipient || recipient.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Invalid recipient. Please use a valid supplier ID.' }, { status: 400 })
    }

    // Create the message
    const message = await prisma.message.create({
      data: {
        fromUserId: session.user.id,
        toUserId: toUserId,
        content: content,
        read: false
      },
      include: {
        fromUser: {
          select: {
            id: true,
            name: true,
            businessName: true,
            role: true
          }
        },
        toUser: {
          select: {
            id: true,
            name: true,
            businessName: true,
            role: true
          }
        }
      }
    })

    // Create notification for supplier
    try {
      console.log('Creating notification for supplier:', toUserId)
      const notification = await prisma.notification.create({
        data: {
          userId: toUserId,
          type: 'message',
          title: `New Message from ${message.fromUser.name || message.fromUser.businessName}`,
          message: content.length > 100 ? `${content.substring(0, 100)}...` : content,
          data: JSON.stringify({
            messageId: message.id,
            fromUserId: session.user.id,
            fromUserName: message.fromUser.name || message.fromUser.businessName,
            actionUrl: `/supplier/messages?buyer=${session.user.id}`
          })
        }
      })
      console.log('Notification created successfully:', notification)

      // Send real-time notification
      try {
        await RealtimeNotificationService.sendMessageNotification(
          toUserId,
          session.user.id,
          message.fromUser.name || message.fromUser.businessName || 'Buyer',
          content,
          toUserId // Using supplier ID as conversation ID
        )
        console.log('Real-time notification sent to supplier')
      } catch (realtimeError) {
        console.error('Error sending real-time notification:', realtimeError)
        // Don't fail the message send if real-time notification fails
      }
    } catch (error) {
      console.error('Error creating notification:', error)
      // Don't fail the message send if notification creation fails
    }

    return NextResponse.json({
      success: true,
      message: message
    })
  } catch (error) {
    console.error('Error sending message:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
