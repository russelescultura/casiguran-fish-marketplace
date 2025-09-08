import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/debug/suppliers-coords - Debug endpoint to see all suppliers and their coordinates
export async function GET(request: NextRequest) {
  try {
    // Get all suppliers with basic info
    const suppliers = await prisma.supplier.findMany({
      select: {
        id: true,
        lat: true,
        lng: true,
        address: true,
        city: true,
        verified: true,
        user: {
          select: {
            businessName: true,
            name: true
          }
        },
        _count: {
          select: {
            listings: true
          }
        }
      }
    })

    console.log('Debug: Found suppliers:', suppliers.length)
    suppliers.forEach((s: {
      id: string
      lat: number | null
      lng: number | null
      address: string | null
      city: string | null
      verified: boolean
      user: { businessName: string | null, name: string | null } | null
      _count: { listings: number }
    }) => {
      console.log(`Supplier ${s.id}: ${s.user?.businessName || s.user?.name} - ${s._count.listings} listings`)
    })

    return NextResponse.json({ 
      suppliers,
      total: suppliers.length,
      message: 'Debug info for suppliers'
    })
  } catch (error) {
    console.error('Error in debug endpoint:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

