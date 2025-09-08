import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/supplier/orders - Get all orders for the authenticated supplier
export async function GET(request: NextRequest) {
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

    // Get orders with related data
    const orders = await prisma.order.findMany({
      where: { supplierId: supplier.id },
      include: {
        buyer: {
          include: {
            user: {
              select: {
                name: true,
                phone: true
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
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ orders })
  } catch (error) {
    console.error('Error fetching supplier orders:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
