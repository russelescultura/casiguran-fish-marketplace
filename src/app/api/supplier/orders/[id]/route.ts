import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// PUT /api/supplier/orders/[id] - Update order status
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { status, supplierNotes } = body

    if (!status) {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 })
    }

    // Check if order exists and belongs to supplier
    const existingOrder = await prisma.order.findFirst({
      where: {
        id: params.id,
        supplier: {
          userId: session.user.id
        }
      }
    })

    if (!existingOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    // Prepare update data
    const updateData: any = {
      status,
      supplierNotes,
      updatedAt: new Date()
    }

    // Set timestamp based on status
    switch (status) {
      case 'ACCEPTED':
        updateData.acceptedAt = new Date()
        break
      case 'READY':
        updateData.readyAt = new Date()
        break
      case 'COMPLETED':
        updateData.completedAt = new Date()
        break
      case 'CANCELED':
        updateData.canceledAt = new Date()
        break
    }

    // Update order
    const updatedOrder = await prisma.order.update({
      where: { id: params.id },
      data: updateData,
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
      }
    })

    return NextResponse.json({ order: updatedOrder })
  } catch (error) {
    console.error('Error updating order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
