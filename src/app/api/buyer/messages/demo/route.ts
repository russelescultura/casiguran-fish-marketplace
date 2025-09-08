import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/buyer/messages/demo - Create demo conversations for testing
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Access denied. Buyer role required.' }, { status: 403 })
    }

    const buyerId = session.user.id

    // Find some suppliers to create demo conversations with
    const suppliers = await prisma.user.findMany({
      where: { role: 'SUPPLIER' },
      take: 3,
      select: { id: true, name: true, businessName: true }
    })

    if (suppliers.length === 0) {
      return NextResponse.json({ error: 'No suppliers found to create demo conversations' }, { status: 404 })
    }

    const demoMessages = [
      {
        content: "Hello! I'm interested in your fresh fish. Do you have bangus available?",
        fromUserId: buyerId,
        toUserId: suppliers[0].id
      },
      {
        content: "Yes, we have fresh bangus available tomorrow morning. Would you like to place an order?",
        fromUserId: suppliers[0].id,
        toUserId: buyerId
      },
      {
        content: "That sounds great! How much per kilo?",
        fromUserId: buyerId,
        toUserId: suppliers[0].id
      },
      {
        content: "₱180 per kilo for fresh bangus. We also have tilapia at ₱120/kg.",
        fromUserId: suppliers[0].id,
        toUserId: buyerId
      },
      {
        content: "Perfect! I'll take 5kg of bangus and 3kg of tilapia.",
        fromUserId: buyerId,
        toUserId: suppliers[0].id
      }
    ]

    // Create demo messages
    const createdMessages = []
    for (const messageData of demoMessages) {
      const message = await prisma.message.create({
        data: {
          fromUserId: messageData.fromUserId,
          toUserId: messageData.toUserId,
          content: messageData.content,
          read: true
        }
      })
      createdMessages.push(message)
    }

    // Create additional conversations with other suppliers
    if (suppliers.length > 1) {
      const additionalMessages = [
        {
          content: "Hi! Do you have galunggong available?",
          fromUserId: buyerId,
          toUserId: suppliers[1].id
        },
        {
          content: "Yes, we have fresh galunggong. ₱150 per kilo.",
          fromUserId: suppliers[1].id,
          toUserId: buyerId
        }
      ]

      for (const messageData of additionalMessages) {
        await prisma.message.create({
          data: {
            fromUserId: messageData.fromUserId,
            toUserId: messageData.toUserId,
            content: messageData.content,
            read: true
          }
        })
      }
    }

    if (suppliers.length > 2) {
      const thirdSupplierMessages = [
        {
          content: "Good morning! I need 2kg of fresh tuna for my restaurant.",
          fromUserId: buyerId,
          toUserId: suppliers[2].id
        },
        {
          content: "Good morning! We have fresh tuna available. ₱250 per kilo.",
          fromUserId: suppliers[2].id,
          toUserId: buyerId
        },
        {
          content: "Excellent! I'll place an order for 2kg. When can I pick it up?",
          fromUserId: buyerId,
          toUserId: suppliers[2].id
        }
      ]

      for (const messageData of thirdSupplierMessages) {
        await prisma.message.create({
          data: {
            fromUserId: messageData.fromUserId,
            toUserId: messageData.toUserId,
            content: messageData.content,
            read: true
          }
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: `Demo conversations created with ${suppliers.length} suppliers`,
      conversationsCreated: createdMessages.length + (suppliers.length - 1) * 2 + (suppliers.length > 2 ? 3 : 0)
    })
  } catch (error) {
    console.error('Error creating demo conversations:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
