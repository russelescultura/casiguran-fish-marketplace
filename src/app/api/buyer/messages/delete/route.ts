import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// DELETE /api/buyer/messages/delete - Delete all messages with a specific supplier
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Access denied. Buyer role required.' }, { status: 403 })
    }

    const { supplierId } = await request.json()

    if (!supplierId) {
      return NextResponse.json({ error: 'Missing supplier ID' }, { status: 400 })
    }

    // Verify the supplier exists
    const supplier = await prisma.user.findUnique({
      where: { id: supplierId },
      select: { id: true, role: true }
    })

    if (!supplier || supplier.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Invalid supplier' }, { status: 400 })
    }

    // Delete all messages between the buyer and this supplier
    const deleteResult = await prisma.message.deleteMany({
      where: {
        OR: [
          { fromUserId: session.user.id, toUserId: supplierId },
          { fromUserId: supplierId, toUserId: session.user.id }
        ]
      }
    })

    return NextResponse.json({
      success: true,
      deletedCount: deleteResult.count,
      message: `Deleted ${deleteResult.count} messages with supplier`
    })
  } catch (error) {
    console.error('Error deleting conversation:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
