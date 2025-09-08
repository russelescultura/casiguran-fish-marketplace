import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/supplier/messages/demo - Create demo messages for testing
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Find a buyer to create demo messages with
    const buyer = await prisma.user.findFirst({
      where: { role: 'BUYER' }
    })

    if (!buyer) {
      return NextResponse.json({ error: 'No buyers found in the system' }, { status: 404 })
    }

    // Create demo messages
    const demoMessages = [
      {
        fromUserId: buyer.id,
        toUserId: session.user.id,
        content: "Hi! I'm interested in your fish products. Do you have any fresh tilapia available?",
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
      },
      {
        fromUserId: session.user.id,
        toUserId: buyer.id,
        content: "Hello! Yes, we have fresh tilapia available. We harvest daily and can deliver within 24 hours.",
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000) // 1 hour ago
      },
      {
        fromUserId: buyer.id,
        toUserId: session.user.id,
        content: "That sounds great! What's your minimum order quantity and pricing?",
        createdAt: new Date(Date.now() - 30 * 60 * 1000) // 30 minutes ago
      }
    ]

    const createdMessages = await Promise.all(
      demoMessages.map(msg => 
        prisma.message.create({
          data: msg,
          include: {
            fromUser: {
              select: {
                name: true,
                email: true
              }
            },
            toUser: {
              select: {
                name: true,
                email: true
              }
            }
          }
        })
      )
    )

    return NextResponse.json({
      message: 'Demo messages created successfully',
      messages: createdMessages
    }, { status: 201 })

  } catch (error) {
    console.error('Error creating demo messages:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
