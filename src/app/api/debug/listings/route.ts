import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/debug/listings - Debug listings data structure
export async function GET(request: NextRequest) {
  try {
    // Get all listings with basic info
    const listings = await prisma.listing.findMany({
      select: {
        id: true,
        supplierId: true,
        speciesId: true,
        grade: true,
        pricePerKg: true,
        minOrderKg: true,
        availableKg: true,
        originalKg: true,
        harvestAt: true,
        freshnessHours: true,
        expiresAt: true,
        supportsDelivery: true,
        supportsPickup: true,
        deliveryFee: true,
        pickupLocation: true,
        contactInfo: true,
        status: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
        supplier: {
          select: {
            id: true,
            userId: true,
            address: true,
            city: true,
            province: true,
            lat: true,
            lng: true,
            verified: true,
            avgRating: true,
            totalReviews: true
          }
        },
        species: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        }
      },
      take: 5
    })

    return NextResponse.json({ 
      success: true, 
      listings,
      count: listings.length,
      message: 'Listings data retrieved successfully'
    })
  } catch (error) {
    console.error('Error fetching listings:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}
