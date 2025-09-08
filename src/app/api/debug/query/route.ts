import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/debug/query - Debug specific listing query
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const listingId = searchParams.get('id')
    
    if (!listingId) {
      return NextResponse.json({ 
        success: false, 
        error: 'Listing ID parameter is required' 
      }, { status: 400 })
    }

    // Try to find the specific listing
    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      include: {
        supplier: {
          include: {
            user: true
          }
        },
        species: true
      }
    })

    if (!listing) {
      // Check if any listings exist at all
      const totalListings = await prisma.listing.count()
      const sampleListings = await prisma.listing.findMany({
        select: { id: true, supplierId: true, speciesId: true },
        take: 3
      })
      
      return NextResponse.json({ 
        success: false, 
        error: 'Listing not found',
        searchedId: listingId,
        totalListings,
        sampleListings,
        message: 'The listing ID you are looking for does not exist in the database'
      }, { status: 404 })
    }

    // Check supplier data
    const supplier = listing.supplier
    const user = supplier?.user

    return NextResponse.json({ 
      success: true, 
      listing: {
        id: listing.id,
        supplierId: listing.supplierId,
        speciesId: listing.speciesId,
        status: listing.status,
        availableKg: listing.availableKg,
        pricePerKg: listing.pricePerKg
      },
      supplier: {
        id: supplier?.id,
        userId: supplier?.userId,
        address: supplier?.address,
        city: supplier?.city,
        province: supplier?.province,
        lat: supplier?.lat,
        lng: supplier?.lng,
        verified: supplier?.verified,
        avgRating: supplier?.avgRating,
        totalReviews: supplier?.totalReviews
      },
      user: user ? {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        businessName: user.businessName
      } : null,
      species: listing.species ? {
        id: listing.species.id,
        name: listing.species.name,
        slug: listing.species.slug
      } : null,
      message: 'Listing found successfully'
    })
  } catch (error) {
    console.error('Error in debug query:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}
