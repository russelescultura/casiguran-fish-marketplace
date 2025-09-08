import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/debug/user-fields - Check User model fields
export async function GET(request: NextRequest) {
  try {
    console.log('Testing User model fields...')
    
    // Get all users with the new fields
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        businessName: true,
        address: true,
        city: true,
        province: true,
        lat: true,
        lng: true
      }
    })
    
    console.log('Users found:', users.length)
    
    // Check which users have the new fields populated
    const usersWithNewFields = users.filter((u: any) => 
      u.businessName || u.address || u.city || u.province || u.lat || u.lng
    )
    
    return NextResponse.json({
      success: true,
      totalUsers: users.length,
      usersWithNewFields: usersWithNewFields.length,
      users: users,
      usersWithNewFieldsList: usersWithNewFields
    })
  } catch (error) {
    console.error('User fields test failed:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'User fields test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
