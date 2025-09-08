import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/test/prisma - Test Prisma connection
export async function GET(request: NextRequest) {
  try {
    // Test basic connection
    const userCount = await prisma.user.count()
    const supplierCount = await prisma.supplier.count()
    const listingCount = await prisma.listing.count()
    
    return NextResponse.json({
      success: true,
      message: 'Prisma connection successful',
      counts: {
        users: userCount,
        suppliers: supplierCount,
        listings: listingCount
      }
    })
  } catch (error) {
    console.error('Prisma connection test failed:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Prisma connection failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
