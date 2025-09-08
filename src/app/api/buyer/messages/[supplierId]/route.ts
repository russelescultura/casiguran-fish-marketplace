import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/buyer/messages/[supplierId] - Get messages for a specific conversation
export async function GET(
  request: NextRequest,
  { params }: { params: { supplierId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Access denied. Buyer role required.' }, { status: 403 })
    }

    const buyerId = session.user.id
    const supplierId = params.supplierId

    // Verify the supplier exists and is actually a supplier
    const supplier = await prisma.user.findUnique({
      where: { id: supplierId },
      select: { role: true }
    })

    if (!supplier || supplier.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 })
    }

    // Get all messages between this buyer and supplier
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          {
            fromUserId: buyerId,
            toUserId: supplierId
          },
          {
            fromUserId: supplierId,
            toUserId: buyerId
          }
        ]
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
      },
      orderBy: {
        createdAt: 'asc'
      }
    })

    // Mark messages from supplier as read
    if (messages.length > 0) {
      await prisma.message.updateMany({
        where: {
          fromUserId: supplierId,
          toUserId: buyerId,
          read: false
        },
        data: {
          read: true
        }
      })

      // Also mark related notifications as read
      await prisma.notification.updateMany({
        where: {
          userId: buyerId,
          type: 'message',
          data: {
            contains: `"fromUserId":"${supplierId}"`
          },
          read: false
        },
        data: {
          read: true
        }
      })
    }

    // Always return success with messages (empty array if no messages exist)
    // This allows new conversations to be created without errors
    const transformedMessages = messages.map((message: {
      id: string
      fromUserId: string
      content: string
      createdAt: Date
      read: boolean
    }) => ({
      id: message.id,
      senderId: message.fromUserId === buyerId ? 'buyer' : 'supplier',
      text: message.content,
      timestamp: message.createdAt.toISOString(),
      isRead: message.read
    }))

    return NextResponse.json({
      success: true,
      messages: transformedMessages
    })
  } catch (error) {
    console.error('Error fetching conversation messages:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
