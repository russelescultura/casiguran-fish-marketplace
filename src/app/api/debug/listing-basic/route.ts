import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/debug/listing-basic - Very basic listing test
export async function GET(request: NextRequest) {
  try {
    console.log('Testing basic listing query...')
    
    // Test 1: Just count listings
    const count = await prisma.listing.count()
    console.log('Listing count:', count)
    
    // Test 2: Get first listing with minimal data
    const listing = await prisma.listing.findFirst({
      select: {
        id: true,
        status: true,
        availableKg: true,
        supplierId: true,
        speciesId: true
      }
    })
    console.log('First listing:', listing)
    
    // Test 3: Get the supplier for this listing
    let supplier = null
    if (listing) {
      supplier = await prisma.supplier.findUnique({
        where: { id: listing.supplierId },
        select: {
          id: true,
          lat: true,
          lng: true,
          user: {
            select: {
              name: true,
              businessName: true
            }
          }
        }
      })
      console.log('Supplier for listing:', supplier)
    }
    
    // Test 4: Get the species for this listing
    let species = null
    if (listing) {
      species = await prisma.species.findUnique({
        where: { id: listing.speciesId },
        select: {
          id: true,
          name: true
        }
      })
      console.log('Species for listing:', species)
    }
    
    return NextResponse.json({
      success: true,
      listingCount: count,
      listing,
      supplier,
      species
    })
  } catch (error) {
    console.error('Basic listing test failed:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Basic listing test failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}



