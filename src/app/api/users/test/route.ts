import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/users/test - Test endpoint to check user existence
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('id')
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID parameter required' }, { status: 400 })
    }

    console.log('Test API: Checking if user exists:', userId)

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    })

    if (user) {
      console.log('Test API: User found:', user.email)
      return NextResponse.json({
        exists: true,
        user: user
      })
    } else {
      console.log('Test API: User not found')
      return NextResponse.json({
        exists: false,
        message: 'User not found in database'
      })
    }
  } catch (error) {
    console.error('Test API: Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
