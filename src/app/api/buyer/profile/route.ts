import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

// GET /api/buyer/profile - Get buyer profile
export async function GET() {
  try {
    console.log('Buyer profile API: GET request received')
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      console.log('Buyer profile API: No session found')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('Buyer profile API: Session user:', { id: session.user.id, role: session.user.role })

    if (session.user.role !== 'BUYER') {
      console.log('Buyer profile API: User role is not BUYER:', session.user.role)
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get buyer profile with user data
    console.log('Buyer profile API: Looking up buyer profile for userId:', session.user.id)
    const buyer = await prisma.buyer.findUnique({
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
            province: true,
            image: true
          }
        }
      }
    })

    console.log('Buyer profile API: Buyer lookup result:', buyer ? 'Found' : 'Not found')

    if (!buyer) {
      // If no buyer profile exists, return basic user data
      console.log('Buyer profile API: No buyer profile found, fetching user data')
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          name: true,
          email: true,
          phone: true,
          businessName: true,
          address: true,
          city: true,
          province: true,
          lat: true,
          lng: true,
          image: true
        }
      })
      
      if (!user) {
        console.log('Buyer profile API: User not found')
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }
      
             console.log('Buyer profile API: Returning user data as buyer profile with:', {
         userCity: user.city,
         userProvince: user.province,
         userAddress: user.address,
         userImage: user.image
       })
       
       const responseData = {
         buyer: {
           userId: session.user.id,
           businessName: user.businessName,
           address: user.address,
           city: user.city,
           province: user.province,
           lat: user.lat,
           lng: user.lng,
           profileImage: user.image,
           user: user
         }
       }
       
       console.log('Buyer profile API: Final response data (no buyer profile):', responseData)
       return NextResponse.json(responseData)
    }

    console.log('Buyer profile API: Returning existing buyer profile with user data:', {
      buyerId: buyer.id,
      userId: buyer.userId,
      userCity: buyer.user?.city,
      userProvince: buyer.user?.province,
      userImage: buyer.user?.image
    })
    
    const responseData = {
      buyer: {
        ...buyer,
        city: buyer.user?.city || null,
        province: buyer.user?.province || null,
        profileImage: buyer.user?.image || null
      }
    }
    
    console.log('Buyer profile API: Final response data:', responseData)
    return NextResponse.json(responseData)
  } catch (error) {
    console.error('Error fetching buyer profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT /api/buyer/profile - Update buyer profile
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await request.formData()
    
    // Debug: Log all form data
    console.log('All form data received:')
    Array.from(formData.entries()).forEach(([key, value]) => {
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
    
    // Handle profile image
    const profileImage = formData.get('profileImage') as File | null
    let imagePath = null

    if (profileImage && profileImage.size > 0) {
      // Create uploads directory if it doesn't exist
      const uploadsDir = join(process.cwd(), 'public', 'uploads', 'buyers')
      if (!existsSync(uploadsDir)) {
        await mkdir(uploadsDir, { recursive: true })
      }

      // Generate unique filename
      const timestamp = Date.now()
      const fileExtension = profileImage.name.split('.').pop()
      const filename = `buyer_${session.user.id}_${timestamp}.${fileExtension}`
      const filePath = join(uploadsDir, filename)
      
      // Convert File to Buffer and save
      const bytes = await profileImage.arrayBuffer()
      const buffer = Buffer.from(bytes)
      await writeFile(filePath, buffer)
      
      // Set relative path for database
      imagePath = `/uploads/buyers/${filename}`
    }
    
    // Debug: Log raw coordinate values
    const rawLat = formData.get('lat') as string
    const rawLng = formData.get('lng') as string
    console.log('Raw coordinates from form:', { rawLat, rawLng })
    
    const lat = parseFloat(rawLat) || 0
    const lng = parseFloat(rawLng) || 0
    
    console.log('Parsed coordinates:', { lat, lng })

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
        lng,
        ...(imagePath && { image: imagePath })
      }
    })

    // Update or create buyer profile
    console.log('Updating buyer with coordinates:', { lat, lng })
    const buyer = await prisma.buyer.upsert({
      where: { userId: session.user.id },
      update: {
        businessName,
        lat,
        lng,
        address,
      },
      create: {
        userId: session.user.id,
        businessName,
        lat,
        lng,
        address,
      }
    })

    return NextResponse.json({ 
      message: 'Profile updated successfully',
      buyer 
    })
  } catch (error) {
    console.error('Error updating buyer profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/buyer/profile - Delete buyer profile
export async function DELETE() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Delete buyer profile
    await prisma.buyer.delete({
      where: { userId: session.user.id }
    })

    // Update user role back to BUYER (default role)
    await prisma.user.update({
      where: { id: session.user.id },
      data: { role: 'BUYER' }
    })

    return NextResponse.json({ message: 'Buyer profile deleted successfully' })
  } catch (error) {
    console.error('Error deleting buyer profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
