import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/notifications/demo - Create demo notifications for testing
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { type } = await request.json()

    // Get user's recent activity to create relevant notifications
    let notifications: any[] = []

    if (session.user.role === 'SUPPLIER') {
      // Get supplier's recent orders and listings
      const supplier = await prisma.supplier.findUnique({
        where: { userId: session.user.id }
      })

      if (supplier) {
        const recentOrders = await prisma.order.findMany({
          where: { supplierId: supplier.id },
          include: {
            buyer: { include: { user: { select: { name: true } } } },
            listing: { include: { species: true } }
          },
          orderBy: { createdAt: 'desc' },
          take: 3
        })

        const recentListings = await prisma.listing.findMany({
          where: { supplierId: supplier.id },
          include: { species: true },
          orderBy: { createdAt: 'desc' },
          take: 2
        })

        // Create order notifications
        recentOrders.forEach((order: {
          id: string
          qtyKg: number
          status: string
          buyer: { user: { name: string | null } }
          supplier?: { user: { name: string | null } }
          listing: { species: { name: string } }
        }, index: number) => {
          if (index === 0) {
            notifications.push({
              type: 'supplier_order',
              title: 'New Order Request',
              message: `${order.buyer.user.name} wants ${order.qtyKg}kg of ${order.listing.species.name}. Please review and accept.`,
              status: 'REQUESTED',
              orderId: order.id,
              actionUrl: `/supplier/orders/${order.id}`,
              timestamp: new Date().toISOString(),
              read: false
            })
          }
        })

        // Create listing notifications
        recentListings.forEach((listing: {
          id: string
          availableKg: number
          species: { name: string }
        }, index: number) => {
          if (index === 0 && listing.availableKg < 50) {
            notifications.push({
              type: 'listing_status',
              title: 'Low Stock Alert',
              message: `Your ${listing.species.name} listing is running low on inventory (${listing.availableKg}kg remaining).`,
              status: 'LOW_STOCK',
              listingId: listing.id,
              actionUrl: `/supplier/listings/${listing.id}`,
              timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
              read: false
            })
          }
        })

        // Add message notifications
        notifications.push({
          type: 'message',
          title: 'New Message from Buyer',
          message: 'A buyer is asking about your latest fish listing. Check your messages!',
          actionUrl: '/supplier/messages',
          timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 minutes ago
          read: false
        })

        // Add a general notification
        notifications.push({
          type: 'general',
          title: 'Welcome to Casiguran Fish Marketplace!',
          message: 'Your supplier account is active. Start by posting your first fish listing to attract buyers.',
          actionUrl: '/supplier/listings/new',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
          read: true
        })
      }
    } else if (session.user.role === 'BUYER') {
      // Get buyer's recent orders
      const buyer = await prisma.buyer.findUnique({
        where: { userId: session.user.id }
      })

      if (buyer) {
        const recentOrders = await prisma.order.findMany({
          where: { buyerId: buyer.id },
          include: {
            supplier: { include: { user: { select: { name: true } } } },
            listing: { include: { species: true } }
          },
          orderBy: { createdAt: 'desc' },
          take: 2
        })

        // Create order notifications for buyers
        recentOrders.forEach((order: {
          id: string
          status: string
          supplier: { user: { name: string | null } }
          listing: { species: { name: string } }
        }, index: number) => {
          if (index === 0) {
            notifications.push({
              type: 'order_status',
              title: 'Order Status Update',
              message: `Your order for ${order.listing.species.name} has been ${order.status.toLowerCase()} by ${order.supplier.user.name}.`,
              status: order.status,
              orderId: order.id,
              actionUrl: `/orders/${order.id}`,
              timestamp: new Date().toISOString(),
              read: false
            })
          }
        })

        // Add message notifications
        notifications.push({
          type: 'message',
          title: 'New Message from Supplier',
          message: 'A supplier replied to your inquiry. Check your messages!',
          actionUrl: '/messages',
          timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString(), // 10 minutes ago
          read: false
        })

        // Add a general notification
        notifications.push({
          type: 'general',
          title: 'Welcome to Casiguran Fish Marketplace!',
          message: 'Discover fresh fish from local suppliers. Browse listings and place your first order.',
          actionUrl: '/listings',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
          read: true
        })
      }
    }

    // Create notifications in the database
    if (notifications.length > 0) {
      try {
        const createdNotifications = await prisma.notification.createMany({
          data: notifications.map(notification => ({
            userId: session.user.id,
            type: notification.type,
            title: notification.title,
            message: notification.message,
            data: JSON.stringify({
              ...(notification.status && { status: notification.status }),
              ...(notification.orderId && { orderId: notification.orderId }),
              ...(notification.listingId && { listingId: notification.listingId }),
              actionUrl: notification.actionUrl
            }),
            read: notification.read
          }))
        })
        
        console.log(`Created ${createdNotifications.count} demo notifications in database`)
      } catch (error) {
        console.error('Error creating demo notifications in database:', error)
      }
    }

    return NextResponse.json({
      success: true,
      notifications: notifications,
      message: `Created ${notifications.length} demo notifications`
    })
  } catch (error) {
    console.error('Error creating demo notifications:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
