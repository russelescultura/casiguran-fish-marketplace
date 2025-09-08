import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/orders/[id] - Get order details
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const orderId = params.id

    // Get order with related data
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        listing: {
          include: {
            species: true,
            supplier: {
              include: {
                user: true
              }
            }
          }
        },
        buyer: {
          include: {
            user: true
          }
        },
        supplier: {
          include: {
            user: true
          }
        }
      }
    })

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    // Check if user has access to this order
    if (session.user.role === 'BUYER') {
      if (order.buyer.userId !== session.user.id) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 })
      }
    } else if (session.user.role === 'SUPPLIER') {
      if (order.supplier.userId !== session.user.id) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 })
      }
    } else if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Transform the data for frontend consumption
    const transformedOrder = {
      id: order.id,
      status: order.status,
      qtyKg: order.qtyKg,
      totalAmount: order.totalAmount,
      method: order.method,
      deliveryAddress: order.deliveryAddress,
      buyerNotes: order.buyerNotes,
      paymentMethod: order.paymentMethod,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      listing: {
        title: `${order.listing.species.name} - ${order.listing.grade || 'Standard'} Grade`,
        price: order.listing.pricePerKg / 100, // Convert from centavos to pesos
        grade: order.listing.grade,
        species: order.listing.species.name
      },
      supplier: {
        businessName: order.supplier.user.businessName || order.supplier.user.name,
        address: order.supplier.address,
        city: order.supplier.city,
        province: order.supplier.province
      },
      buyer: {
        name: order.buyer.user.name,
        email: order.buyer.user.email
      }
    }

    return NextResponse.json({
      success: true,
      order: transformedOrder
    })

  } catch (error) {
    console.error('Error fetching order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH /api/orders/[id] - Update order status
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const orderId = params.id
    const body = await request.json()
    const { status, notes } = body

    // Get order to check access
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        supplier: true
      }
    })

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    // Only suppliers can update their orders
    if (session.user.role === 'SUPPLIER') {
      if (order.supplier.userId !== session.user.id) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 })
      }
    } else if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Update order
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: status,
        supplierNotes: notes || undefined
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Order updated successfully',
      order: updatedOrder
    })

  } catch (error) {
    console.error('Error updating order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}



