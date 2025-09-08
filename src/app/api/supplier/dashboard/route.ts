import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/supplier/dashboard - Get dashboard statistics for supplier
export async function GET() {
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

    // Get active listings count
    const activeListings = await prisma.listing.count({
      where: {
        supplierId: supplier.id,
        status: 'AVAILABLE'
      }
    })

    // Get total sales (completed orders)
    const totalSales = await prisma.order.aggregate({
      where: {
        supplierId: supplier.id,
        status: 'COMPLETED'
      },
      _sum: {
        totalAmount: true
      }
    })

    // Get new messages count (unread)
    const newMessages = await prisma.message.count({
      where: {
        toUserId: session.user.id,
        read: false
      }
    })

    // Get average rating
    const avgRating = supplier.avgRating

    // Get recent orders
    const recentOrders = await prisma.order.findMany({
      where: {
        supplierId: supplier.id
      },
      include: {
        buyer: {
          include: {
            user: {
              select: {
                name: true
              }
            }
          }
        },
        listing: {
          include: {
            species: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 5
    })

    // Get recent listings
    const recentListings = await prisma.listing.findMany({
      where: {
        supplierId: supplier.id
      },
      include: {
        species: true
      },
      orderBy: { createdAt: 'desc' },
      take: 5
    })

    // Calculate total views and inquiries (placeholder - would need tracking system)
    const totalViews = 0 // Placeholder
    const totalInquiries = 0 // Placeholder

    return NextResponse.json({
      success: true,
      activeListings,
      totalSales: totalSales._sum.totalAmount || 0, // Keep in centavos for frontend formatting
      newMessages,
      avgRating,
      recentOrders,
      recentListings
    }, { status: 200 })
  } catch (error) {
    console.error('Error fetching dashboard data:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
