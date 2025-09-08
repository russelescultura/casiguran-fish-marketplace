import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import RealtimeNotificationService from '@/lib/realtime-notifications'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { type, title, message, userId } = await request.json()

    if (!type || !title || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Send real-time notification
    const notification = await RealtimeNotificationService.sendToUser(
      userId || session.user.id,
      {
        type: type || 'general',
        title,
        message,
        actionUrl: '/messages'
      }
    )

    return NextResponse.json({
      success: true,
      notification,
      message: 'Real-time notification sent successfully'
    })
  } catch (error) {
    console.error('Error sending real-time notification:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

