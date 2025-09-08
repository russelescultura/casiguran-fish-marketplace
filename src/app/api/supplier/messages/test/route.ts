import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/supplier/messages/test - Test endpoint for debugging
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get basic info about the supplier
    const supplier = await prisma.supplier.findUnique({
      where: { userId: session.user.id },
      include: {
        user: true
      }
    })

    if (!supplier) {
      return NextResponse.json({ error: 'Supplier profile not found' }, { status: 404 })
    }

    // Get message statistics
    const sentMessages = await prisma.message.count({
      where: { fromUserId: session.user.id }
    })

    const receivedMessages = await prisma.message.count({
      where: { toUserId: session.user.id }
    })

    const totalMessages = await prisma.message.count()

    // Get all users for reference
    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    })

    // Get recent messages
    const recentMessages = await prisma.message.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        fromUser: {
          select: {
            name: true,
            email: true,
            role: true
          }
        },
        toUser: {
          select: {
            name: true,
            email: true,
            role: true
          }
        }
      }
    })

    return NextResponse.json({
      supplier: {
        id: supplier.id,
        userId: supplier.userId,
        name: supplier.user.name,
        email: supplier.user.email,
        role: supplier.user.role
      },
      statistics: {
        sentMessages,
        receivedMessages,
        totalMessages
      },
      allUsers,
      recentMessages
    })
  } catch (error) {
    console.error('Error in test endpoint:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
