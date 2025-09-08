import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/debug/simple - Simple debug endpoint
export async function GET(request: NextRequest) {
  try {
    // Just get basic listing data
    const listings = await prisma.listing.findMany({
      select: {
        id: true,
        status: true,
        availableKg: true,
        supplierId: true,
        speciesId: true
      }
    })

    // Get basic supplier data
    const suppliers = await prisma.supplier.findMany({
      select: {
        id: true,
        userId: true,
        lat: true,
        lng: true
      }
    })

    // Get basic user data
    const users = await prisma.user.findMany({
      select: {
        id: true,
        role: true,
        businessName: true
      }
    })

    return NextResponse.json({
      success: true,
      counts: {
        listings: listings.length,
        suppliers: suppliers.length,
        users: users.length
      },
      sampleListings: listings.slice(0, 3),
      sampleSuppliers: suppliers.slice(0, 3),
      sampleUsers: users.slice(0, 3)
    })
  } catch (error) {
    console.error('Simple debug failed:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Simple debug failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
