import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/supplier/profile/[id] - Get supplier profile by ID (supplier.id) or userId (supplier.userId)
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const param = params.id

    if (!param) {
      return NextResponse.json({ error: 'Supplier ID is required' }, { status: 400 })
    }

    // Try by supplier.id first
    let supplier = await prisma.supplier.findUnique({
      where: { id: param },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            phone: true,
            businessName: true,
            address: true,
            city: true,
            province: true,
            image: true
          }
        }
      }
    })

    // If not found, try by supplier.userId (param provided is a userId)
    if (!supplier) {
      const byUser = await prisma.supplier.findUnique({
        where: { userId: param },
        include: {
          user: {
            select: {
              name: true,
              email: true,
              phone: true,
              businessName: true,
              address: true,
              city: true,
              province: true,
              image: true
            }
          }
        }
      })
      if (byUser) supplier = byUser
    }

    if (!supplier) {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 })
    }

    // Return public supplier information (prefer supplier.profileImage; fallback to user.image)
    return NextResponse.json({ 
      supplier: {
        id: supplier.id,
        userId: supplier.userId,
        businessName: supplier.user.businessName,
        address: supplier.user.address,
        city: supplier.user.city,
        province: supplier.user.province,
        verified: supplier.verified,
        avgRating: supplier.avgRating,
        totalReviews: supplier.totalReviews,
        bio: supplier.bio,
        operatingHours: supplier.operatingHours,
        certifications: supplier.certifications,
        profileImage: supplier.profileImage || supplier.user.image || null
      }
    })
  } catch (error) {
    console.error('Error fetching supplier profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
