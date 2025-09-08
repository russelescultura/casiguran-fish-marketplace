import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/users/search - Search for users by business name, phone, or email
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    
    if (!query) {
      return NextResponse.json({ error: 'Search query required' }, { status: 400 })
    }

    console.log('Search API: Searching for:', query)

    // Search for users by business name, phone, or email
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { businessName: { contains: query } },
          { phone: { contains: query } },
          { email: { contains: query } },
          { name: { contains: query } }
        ]
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        businessName: true,
        role: true,
        address: true,
        city: true,
        province: true
      },
      take: 10
    })

    console.log('Search API: Found', users.length, 'users')

    return NextResponse.json({
      success: true,
      users: users
    })
  } catch (error) {
    console.error('Search API: Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
