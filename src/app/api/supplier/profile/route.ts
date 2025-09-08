import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

// GET /api/supplier/profile - Get supplier profile
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get supplier profile with user data
    const supplier = await prisma.supplier.findUnique({
      where: { userId: session.user.id },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            phone: true,
            businessName: true,
            address: true,
            city: true,
            province: true
          }
        }
      }
    })

    if (!supplier) {
      return NextResponse.json({ error: 'Supplier profile not found' }, { status: 404 })
    }

    return NextResponse.json({ supplier })
  } catch (error) {
    console.error('Error fetching supplier profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT /api/supplier/profile - Update supplier profile
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await request.formData()
    
    // Debug: Log all form data
    console.log('All form data received:')
    formData.forEach((value, key) => {
      console.log(`${key}:`, value)
    })
    
    // Extract form data
    const name = formData.get('name') as string
    const email = formData.get('email') as string
    const phone = formData.get('phone') as string
    const businessName = formData.get('businessName') as string
    const address = formData.get('address') as string
    const city = formData.get('city') as string
    const province = formData.get('province') as string
    
    // Debug: Log raw coordinate values
    const rawLat = formData.get('lat') as string
    const rawLng = formData.get('lng') as string
    console.log('Raw coordinates from form:', { rawLat, rawLng })
    
    const lat = parseFloat(rawLat) || 0
    const lng = parseFloat(rawLng) || 0
    
    console.log('Parsed coordinates:', { lat, lng })
    
    const bio = formData.get('bio') as string
    const operatingHours = formData.get('operatingHours') as string
    const certifications = formData.get('certifications') as string
    
    // Handle profile image
    const profileImage = formData.get('profileImage') as File | null
    let imagePath = null

    if (profileImage && profileImage.size > 0) {
      // Create uploads directory if it doesn't exist
      const uploadsDir = join(process.cwd(), 'public', 'uploads', 'suppliers')
      if (!existsSync(uploadsDir)) {
        await mkdir(uploadsDir, { recursive: true })
      }

      // Generate unique filename
      const timestamp = Date.now()
      const fileExtension = profileImage.name.split('.').pop()
      const filename = `supplier_${session.user.id}_${timestamp}.${fileExtension}`
      const filePath = join(uploadsDir, filename)
      
      // Convert File to Buffer and save
      const bytes = await profileImage.arrayBuffer()
      const buffer = Buffer.from(bytes)
      await writeFile(filePath, buffer)
      
      // Set relative path for database
      imagePath = `/uploads/suppliers/${filename}`
    }

    // Validate required fields
    if (!name || !email || !address) {
      return NextResponse.json({ error: 'Name, email, and address are required' }, { status: 400 })
    }

    // Update user data
    console.log('Updating user with coordinates:', { lat, lng })
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name,
        email,
        phone,
        businessName,
        address,
        city,
        province,
        lat,
        lng
      }
    })

    // Update or create supplier profile
    console.log('Updating supplier with coordinates:', { lat, lng })
    const supplier = await prisma.supplier.upsert({
      where: { userId: session.user.id },
      update: {
        bio,
        lat,
        lng,
        address,
        city,
        province,
        operatingHours: operatingHours || null,
        certifications: certifications || null,
        ...(imagePath && { profileImage: imagePath })
      },
      create: {
        userId: session.user.id,
        bio,
        lat,
        lng,
        address,
        city,
        province,
        operatingHours: operatingHours || null,
        certifications: certifications || null,
        profileImage: imagePath,
        verified: false,
        avgRating: 0.0,
        totalReviews: 0
      }
    })

    return NextResponse.json({ 
      message: 'Profile updated successfully',
      supplier 
    })
  } catch (error) {
    console.error('Error updating supplier profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/supplier/profile - Delete supplier profile
export async function DELETE() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Delete supplier profile
    await prisma.supplier.delete({
      where: { userId: session.user.id }
    })

    // Update user role back to BUYER
    await prisma.user.update({
      where: { id: session.user.id },
      data: { role: 'BUYER' }
    })

    return NextResponse.json({ message: 'Supplier profile deleted successfully' })
  } catch (error) {
    console.error('Error deleting supplier profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
