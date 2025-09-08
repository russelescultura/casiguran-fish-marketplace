import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { buyerId, type, title, message, orderId, status } = await request.json()

    if (!buyerId || !type || !title || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Verify the buyer exists
    const buyer = await prisma.user.findUnique({
      where: { id: buyerId },
      include: { buyer: true }
    })

    if (!buyer) {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 })
    }

    // Create notification in database (optional - for persistence)
    const notification = await prisma.notification.create({
      data: {
        userId: buyerId,
        type,
        title,
        message,
        data: JSON.stringify({ orderId, status }),
        read: false
      }
    })

    // For now, we'll just return success
    // In a real implementation, you might want to:
    // 1. Send push notifications
    // 2. Send email notifications
    // 3. Send SMS notifications
    // 4. Use WebSockets for real-time updates

    return NextResponse.json({ 
      success: true, 
      notification: {
        id: notification.id,
        message: 'Notification sent successfully'
      }
    })

  } catch (error) {
    console.error('Error sending notification:', error)
    return NextResponse.json({ error: 'Failed to send notification' }, { status: 500 })
  }
}
