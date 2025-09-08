import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// PUT /api/user/profile - Update user profile
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    
    // Extract form data
    const { name, email, phone, businessName, address, city, province } = body

    // Validate required fields
    if (!name || !email) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 })
    }

    // Update user data
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name,
        email,
        phone,
        businessName,
        address,
        city,
        province,
        lat: parseFloat(body.lat) || null,
        lng: parseFloat(body.lng) || null
      }
    })

    // If user is a buyer, also update buyer profile
    if (session.user.role === 'BUYER') {
      await prisma.buyer.upsert({
        where: { userId: session.user.id },
        update: {
          businessName,
          lat: parseFloat(body.lat) || null,
          lng: parseFloat(body.lng) || null,
          address,
        },
        create: {
          userId: session.user.id,
          businessName,
          lat: parseFloat(body.lat) || null,
          lng: parseFloat(body.lng) || null,
          address,
        }
      })
    }

    return NextResponse.json({ 
      message: 'Profile updated successfully',
      user: updatedUser
    })
  } catch (error) {
    console.error('Error updating user profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
