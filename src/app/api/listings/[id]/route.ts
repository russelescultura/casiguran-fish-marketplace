import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/listings/[id] - Get listing by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    if (!id) {
      return NextResponse.json({ error: 'Listing ID is required' }, { status: 400 })
    }

    // Fetch listing with supplier and species information
    const listing = await prisma.listing.findUnique({
      where: { id },
      include: {
        supplier: {
          include: {
            user: true
          }
        },
        species: true,
        photos: {
          orderBy: { ordering: 'asc' }
        }
      }
    })

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
    }

    // Transform the data to match the frontend interface
    const transformedListing = {
      id: listing.id,
      title: `${listing.species.name} - ${listing.grade || 'Standard'} Grade`,
      description: listing.notes || `Fresh ${listing.species.name} available for purchase.`,
      // Keep fields the page actually uses
      pricePerKg: listing.pricePerKg, // centavos, page divides by 100
      availableKg: listing.availableKg,
      category: 'Freshwater', // Default category since it doesn't exist in Species model
      photos: listing.photos || [], // Include photos from the database
      status: listing.status,
      createdAt: listing.createdAt.toISOString(),
      updatedAt: listing.updatedAt.toISOString(),
      // Additional fields from the actual schema
      grade: listing.grade,
      minOrderKg: listing.minOrderKg,
      originalKg: listing.originalKg,
      harvestAt: listing.harvestAt.toISOString(),
      freshnessHours: listing.freshnessHours,
      expiresAt: listing.expiresAt.toISOString(),
      supportsDelivery: listing.supportsDelivery,
      supportsPickup: listing.supportsPickup,
      deliveryFee: listing.deliveryFee ?? null, // centavos
      pickupLocation: listing.pickupLocation,
      contactInfo: listing.contactInfo,
      species: {
        id: String(listing.species.id),
        name: listing.species.name,
        slug: listing.species.slug
      },
      supplier: {
        id: listing.supplier.id,
        user: {
          id: listing.supplier.user.id
        },
        businessName: listing.supplier.user?.businessName || listing.supplier.user?.name || 'N/A',
        profileImage: listing.supplier.profileImage || null,
        address: listing.supplier.address || 'N/A',
        city: listing.supplier.city || 'N/A',
        province: listing.supplier.province || 'N/A',
        lat: listing.supplier.lat || 0,
        lng: listing.supplier.lng || 0,
        phone: listing.supplier.user?.phone || 'N/A',
        email: listing.supplier.user?.email || 'N/A',
        verified: listing.supplier.verified,
        avgRating: listing.supplier.avgRating,
        totalReviews: listing.supplier.totalReviews
      }
    }

    return NextResponse.json({ listing: transformedListing })
  } catch (error) {
    console.error('Error fetching listing:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
