import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/listings/buyer - Get listings for buyers
export async function GET(request: NextRequest) {
  try {
    // Get query parameters for filtering
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const maxPrice = searchParams.get('maxPrice')
    const category = searchParams.get('category')
    const status = searchParams.get('status') || 'AVAILABLE'
    const showAll = searchParams.get('showAll') === 'true'

    // Debug logging removed for production

    // Build where clause for filtering - start with less restrictive filters
    const whereClause: any = {}
    
    // Only apply filters if not showing all
    if (!showAll) {
      // Only filter by status if not showing all
      if (status !== 'ALL') {
        whereClause.status = status as 'AVAILABLE' | 'LOW_STOCK' | 'SOLD_OUT' | 'EXPIRED'
      }
      // Only filter by availableKg if not showing all
      whereClause.availableKg = { gt: 0 }
    }

    // Add search filter
    if (search) {
      whereClause.OR = [
        {
          species: {
            name: { contains: search, mode: 'insensitive' }
          }
        },
        {
          supplier: {
            user: {
              businessName: { contains: search, mode: 'insensitive' }
            }
          }
        },
        {
          supplier: {
            city: { contains: search, mode: 'insensitive' }
          }
        }
      ]
    }

    // Add price filter
    if (maxPrice) {
      whereClause.pricePerKg = { lte: parseInt(maxPrice) * 100 } // Convert to centavos
    }

    // Add category filter - REMOVED since Species model doesn't have category field
    // if (category) {
    //   whereClause.species = {
    //     category: category
    //   }
    // }

    // Debug logging removed for production

    // Fetch listings with supplier and species information - simplified version
    const listings = await prisma.listing.findMany({
      where: whereClause,
      include: {
        supplier: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                businessName: true
              }
            }
          }
        },
        species: true,
        photos: {
          orderBy: { ordering: 'asc' }
        }
      },
      orderBy: [
        { status: 'asc' },
        { harvestAt: 'desc' },
        { createdAt: 'desc' }
      ]
    })

    // Debug logging removed for production

    // Transform the data to match the frontend interface
    const transformedListings = listings.map((listing: any) => ({
      id: listing.id,
      title: `${listing.species.name} - ${listing.grade || 'Standard'} Grade`,
      price: listing.pricePerKg / 100, // Convert from centavos to pesos
      unit: 'kg',
      quantity: listing.availableKg,
      status: listing.status,
      freshnessHours: listing.freshnessHours,
      harvestAt: listing.harvestAt.toISOString(),
      createdAt: listing.createdAt.toISOString(),
      photos: listing.photos.map((photo: any) => ({
        id: photo.id,
        url: photo.url,
        caption: photo.caption,
        ordering: photo.ordering
      })),
      supplier: {
        id: listing.supplier.user.id,
        businessName: listing.supplier.user.businessName || listing.supplier.user.name || 'N/A',
        address: listing.supplier.address || 'N/A',
        city: listing.supplier.city || 'N/A',
        province: listing.supplier.province || 'N/A',
        lat: listing.supplier.lat || 0,
        lng: listing.supplier.lng || 0,
        verified: listing.supplier.verified || false,
        avgRating: listing.supplier.avgRating || 0,
        totalReviews: listing.supplier.totalReviews || 0
      },
      species: {
        name: listing.species.name,
        category: 'Freshwater' // Default category since it doesn't exist in Species model
      }
    }))

    console.log(`Transformed ${transformedListings.length} listings`)

    return NextResponse.json({ 
      listings: transformedListings,
      total: transformedListings.length
    })
  } catch (error) {
    console.error('Error fetching buyer listings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
