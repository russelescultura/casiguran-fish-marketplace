import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/species - Get all available fish species
export async function GET() {
  try {
    const species = await prisma.species.findMany({
      orderBy: { name: 'asc' }
    })

    return NextResponse.json({ species })
  } catch (error) {
    console.error('Error fetching species:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
