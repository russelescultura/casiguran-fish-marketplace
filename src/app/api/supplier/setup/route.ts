import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/supplier/setup - Create supplier profile
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Check if supplier profile already exists
    const existingSupplier = await prisma.supplier.findUnique({
      where: { userId: session.user.id }
    })

    if (existingSupplier) {
      return NextResponse.json({ error: 'Supplier profile already exists' }, { status: 400 })
    }

    const body = await request.json()
    const {
      bio,
      lat,
      lng,
      address,
      barangay,
      city,
      province,
      operatingHours,
      certifications
    } = body

    // Validate required fields
    if (!address || !barangay) {
      return NextResponse.json({ error: 'Address and barangay are required' }, { status: 400 })
    }
    
    if (lat === 0 && lng === 0) {
      return NextResponse.json({ error: 'Please set your business location' }, { status: 400 })
    }

    // Create supplier profile
    const supplier = await prisma.supplier.create({
      data: {
        userId: session.user.id,
        bio,
        lat: lat || 0,
        lng: lng || 0,
        address,
        barangay,
        city: city || 'Casiguran',
        province: province || 'Sorsogon',
        operatingHours: operatingHours || {},
        certifications,
        verified: false,
        avgRating: 0.0,
        totalReviews: 0
      }
    })

    return NextResponse.json({ supplier }, { status: 201 })
  } catch (error) {
    console.error('Error creating supplier profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
