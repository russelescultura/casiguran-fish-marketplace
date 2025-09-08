import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/supplier/messages/[buyerId] - Get messages between supplier and buyer
export async function GET(
  request: NextRequest,
  { params }: { params: { buyerId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Verify buyer exists
    const buyer = await prisma.user.findUnique({
      where: { id: params.buyerId }
    })

    if (!buyer || buyer.role !== 'BUYER') {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 })
    }

    // Get messages between supplier and buyer
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { fromUserId: session.user.id, toUserId: params.buyerId },
          { fromUserId: params.buyerId, toUserId: session.user.id }
        ]
      },
      include: {
        fromUser: {
          select: {
            name: true,
            image: true
          }
        },
        toUser: {
          select: {
            name: true,
            image: true
          }
        }
      },
      orderBy: { createdAt: 'asc' }
    })

    // Mark messages as read
    await prisma.message.updateMany({
      where: {
        fromUserId: params.buyerId,
        toUserId: session.user.id,
        read: false
      },
      data: { read: true }
    })

    // Also mark related notifications as read
    await prisma.notification.updateMany({
      where: {
        userId: session.user.id,
        type: 'message',
        data: {
          contains: `"fromUserId":"${params.buyerId}"`
        },
        read: false
      },
      data: {
        read: true
      }
    })

    return NextResponse.json({ messages })
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
