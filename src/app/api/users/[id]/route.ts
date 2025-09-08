import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/users/[id] - Get user information by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    console.log('API: Looking up user with ID:', params.id)
    
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      console.log('API: Unauthorized - no session')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('API: Session user ID:', session.user.id, 'Role:', session.user.role)

    // Get user information
    const user = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        buyer: true,
        supplier: true
      }
    })

    console.log('API: User lookup result:', user ? 'Found' : 'Not found')

    if (!user) {
      console.log('API: User not found in database')
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    console.log('API: User found, returning data for:', user.email)

    // Return safe user information
    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      image: user.image,
      businessName: user.businessName,
      phone: user.phone,
      address: user.address,
      city: user.city,
      province: user.province,
      lat: user.lat,
      lng: user.lng,
      buyer: user.buyer,
      supplier: user.supplier
    })
  } catch (error) {
    console.error('API: Error in user lookup:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH /api/users/[id] - Update user information
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only allow users to update their own profile or admins to update any profile
    if (session.user.id !== params.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    
    // Only allow updating specific fields for security
    const allowedFields = ['role', 'name', 'email', 'phone', 'businessName', 'address', 'city', 'province', 'lat', 'lng']
    const updateData: any = {}
    
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: params.id },
      data: updateData
    })

    return NextResponse.json({ 
      message: 'User updated successfully',
      user: updatedUser
    })
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
