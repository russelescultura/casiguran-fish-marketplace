import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/debug/listing-simple - Very simple listing test
export async function GET(request: NextRequest) {
  try {
    console.log('Testing simple listing query...')
    
    // Test 1: Just get the listing without includes
    const basicListing = await prisma.listing.findUnique({
      where: { id: 'cmepk58pb000111fdscr6dpkk' },
      select: {
        id: true,
        supplierId: true,
        speciesId: true,
        grade: true,
        pricePerKg: true,
        availableKg: true,
        status: true
      }
    })
    console.log('Basic listing:', basicListing)
    
    // Test 2: Get listing with just supplier (no user)
    const listingWithSupplier = await prisma.listing.findUnique({
      where: { id: 'cmepk58pb000111fdscr6dpkk' },
      include: {
        supplier: {
          select: {
            id: true,
            lat: true,
            lng: true,
            address: true,
            city: true,
            province: true
          }
        }
      }
    })
    console.log('Listing with supplier:', listingWithSupplier)
    
    // Test 3: Get listing with supplier and species
    const listingWithSupplierAndSpecies = await prisma.listing.findUnique({
      where: { id: 'cmepk58pb000111fdscr6dpkk' },
      include: {
        supplier: {
          select: {
            id: true,
            lat: true,
            lng: true,
            address: true,
            city: true,
            province: true
          }
        },
        species: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })
    console.log('Listing with supplier and species:', listingWithSupplierAndSpecies)
    
    // Test 4: Get listing with supplier.user (this is where it might fail)
    let listingWithUser = null
    try {
      listingWithUser = await prisma.listing.findUnique({
        where: { id: 'cmepk58pb000111fdscr6dpkk' },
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
          }
        }
      })
      console.log('Listing with supplier.user:', listingWithUser)
    } catch (error) {
      console.error('Failed to get listing with supplier.user:', error)
    }
    
    return NextResponse.json({
      success: true,
      basicListing,
      listingWithSupplier,
      listingWithSupplierAndSpecies,
      listingWithUser
    })
    
  } catch (error) {
    console.error('Simple listing test failed:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Simple listing test failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}



