import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/buyer/ratable-orders - Get orders that can be rated by buyer
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Access denied. Buyer role required.' }, { status: 403 })
    }

    const buyerId = session.user.id

    // Get buyer profile
    const buyer = await prisma.buyer.findUnique({
      where: { userId: buyerId }
    })

    if (!buyer) {
      return NextResponse.json({ error: 'Buyer profile not found' }, { status: 404 })
    }

    // Get completed orders that haven't been rated yet
    const ratableOrders = await prisma.order.findMany({
      where: {
        buyerId: buyer.id,
        status: 'COMPLETED',
        review: null // No review exists yet
      },
      include: {
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                businessName: true,
                image: true
              }
            }
          }
        },
        listing: {
          include: {
            species: {
              select: {
                name: true
              }
            }
          }
        }
      },
      orderBy: { completedAt: 'desc' },
      take: 20
    })

    // Get recently rated orders (for reference)
    const recentlyRatedOrders = await prisma.order.findMany({
      where: {
        buyerId: buyer.id,
        status: 'COMPLETED',
        review: {
          isNot: null
        }
      },
      include: {
        supplier: {
          include: {
            user: {
              select: {
                name: true,
                businessName: true,
                image: true
              }
            }
          }
        },
        listing: {
          include: {
            species: {
              select: {
                name: true
              }
            }
          }
        },
        review: {
          select: {
            rating: true,
            comment: true,
            createdAt: true
          }
        }
      },
      orderBy: { completedAt: 'desc' },
      take: 10
    })

    return NextResponse.json({
      success: true,
      ratableOrders: ratableOrders,
      recentlyRatedOrders: recentlyRatedOrders
    })
  } catch (error) {
    console.error('Error fetching ratable orders:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
