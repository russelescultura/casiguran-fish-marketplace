import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/debug/listings-simple - Very simple listings test
export async function GET(request: NextRequest) {
  try {
    // Just get the first listing with minimal data
    const listing = await prisma.listing.findFirst({
      select: {
        id: true,
        status: true,
        availableKg: true
      }
    })
    
    return NextResponse.json({
      success: true,
      listing,
      message: listing ? 'Found a listing!' : 'No listings found'
    })
  } catch (error) {
    console.error('Simple listing test failed:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Simple listing test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
