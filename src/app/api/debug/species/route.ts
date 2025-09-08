import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/debug/species - Check Species table
export async function GET(request: NextRequest) {
  try {
    // Get all species
    const species = await prisma.species.findMany()
    
    // Get species count
    const speciesCount = await prisma.species.count()
    
    // Get a sample species to see the structure
    const sampleSpecies = species.length > 0 ? species[0] : null
    
    return NextResponse.json({
      success: true,
      speciesCount,
      species: species,
      sampleSpecies,
      message: speciesCount === 0 ? 'No species found - this might be the issue!' : 'Species found'
    })
  } catch (error) {
    console.error('Species debug failed:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Species debug failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
