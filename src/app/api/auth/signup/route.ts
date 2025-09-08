import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import * as bcrypt from 'bcryptjs'
import { z } from 'zod'

const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone number must be at least 10 characters'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['BUYER', 'SUPPLIER']),
  businessName: z.string().optional(),
  address: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate input
    const validatedData = signupSchema.parse(body)
    
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: validatedData.email },
          { phone: validatedData.phone }
        ]
      }
    })

    if (existingUser) {
      if (existingUser.email === validatedData.email) {
        return NextResponse.json(
          { error: 'Email already registered' },
          { status: 400 }
        )
      }
      if (existingUser.phone === validatedData.phone) {
        return NextResponse.json(
          { error: 'Phone number already registered' },
          { status: 400 }
        )
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(validatedData.password, 12)

    // Create user
    const user = await prisma.user.create({
      data: {
        name: validatedData.name,
        email: validatedData.email,
        phone: validatedData.phone,
        role: validatedData.role,
        hashedPassword,
        emailVerified: new Date(), // Auto-verify for demo
        phoneVerified: new Date(), // Auto-verify for demo
      }
    })

    // Create role-specific profile
    if (validatedData.role === 'BUYER') {
      await prisma.buyer.create({
        data: {
          userId: user.id,
          businessName: validatedData.businessName || null,
          address: validatedData.address || null,
        }
      })
    } else if (validatedData.role === 'SUPPLIER') {
      if (!validatedData.address) {
        return NextResponse.json(
          { error: 'Address is required for suppliers' },
          { status: 400 }
        )
      }

      await prisma.supplier.create({
        data: {
          userId: user.id,
          address: validatedData.address,
          lat: 12.8797, // Default to Casiguran center
          lng: 124.0084,
          city: 'Casiguran',
          province: 'Sorsogon',
        }
      })
    }

    // Return success (without password)
    const { hashedPassword: _, ...userWithoutPassword } = user
    
    return NextResponse.json({
      message: 'User created successfully',
      user: userWithoutPassword
    }, { status: 201 })

  } catch (error) {
    console.error('Signup error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
