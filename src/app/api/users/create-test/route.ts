import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// POST /api/users/create-test - Create a test buyer user
export async function POST(request: NextRequest) {
  try {
    console.log('Create Test API: Creating test buyer user')
    
    // Create a test buyer user
    const testUser = await prisma.user.create({
      data: {
        name: 'Test Buyer',
        email: 'testbuyer@example.com',
        hashedPassword: '$2a$10$dummy.hash.for.testing', // Dummy hash
        role: 'BUYER',
        businessName: 'Test Business',
        phone: '+1234567890',
        address: '123 Test Street',
        city: 'Test City',
        province: 'Test Province',
        lat: 40.7128,
        lng: -74.0060,
        lastActive: new Date(),
        buyer: {
          create: {
            // Add any buyer-specific fields if needed
          }
        }
      },
      include: {
        buyer: true
      }
    })

    console.log('Create Test API: Test user created:', testUser.email)

    return NextResponse.json({
      success: true,
      message: 'Test buyer user created successfully',
      user: {
        id: testUser.id,
        name: testUser.name,
        email: testUser.email,
        role: testUser.role,
        businessName: testUser.businessName
      }
    })
  } catch (error) {
    console.error('Create Test API: Error creating test user:', error)
    return NextResponse.json({ 
      error: 'Failed to create test user',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
