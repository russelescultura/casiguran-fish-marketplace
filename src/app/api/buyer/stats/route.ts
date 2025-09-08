import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/buyer/stats - Get buyer statistics
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get buyer ID
    const buyer = await prisma.buyer.findUnique({
      where: { userId: session.user.id }
    })

    if (!buyer) {
      return NextResponse.json({ error: 'Buyer profile not found' }, { status: 404 })
    }

    // Fetch buyer statistics
    const [
      totalOrders,
      totalSpent,
      favoriteSuppliers,
      lastOrder
    ] = await Promise.all([
      // Total orders count
      prisma.order.count({
        where: { buyerId: buyer.id }
      }),

      // Total amount spent (sum of all completed orders)
      prisma.order.aggregate({
        where: { 
          buyerId: buyer.id,
          status: 'COMPLETED'
        },
        _sum: {
          totalAmount: true
        }
      }),

      // Favorite suppliers count (suppliers with multiple orders)
      prisma.order.groupBy({
        by: ['supplierId'],
        where: { buyerId: buyer.id },
        having: {
          supplierId: {
            _count: { gt: 1 }
          }
        }
      }),

      // Last order date
      prisma.order.findFirst({
        where: { buyerId: buyer.id },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true }
      })
    ])

    // Calculate total spent in pesos
    const totalSpentAmount = totalSpent._sum.totalAmount || 0
    const totalSpentPesos = totalSpentAmount / 100 // Convert from centavos to pesos

    // Calculate favorite suppliers count
    const favoriteSuppliersCount = favoriteSuppliers.length

    // Get last order date
    const lastOrderDate = lastOrder?.createdAt

    const stats = {
      totalOrders,
      totalSpent: totalSpentPesos,
      favoriteSuppliers: favoriteSuppliersCount,
      lastOrderDate: lastOrderDate?.toISOString()
    }

    return NextResponse.json({ stats })
  } catch (error) {
    console.error('Error fetching buyer stats:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
