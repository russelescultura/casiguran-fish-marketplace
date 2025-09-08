import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/supplier/listings/[id] - Get a specific listing
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const listing = await prisma.listing.findFirst({
      where: {
        id: params.id,
        supplier: {
          userId: session.user.id
        }
      },
      include: {
        species: true,
        photos: {
          orderBy: { ordering: 'asc' }
        }
      }
    })

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
    }

    return NextResponse.json({ listing })
  } catch (error) {
    console.error('Error fetching listing:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT /api/supplier/listings/[id] - Update a listing
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await request.formData()
    
    // Extract form data
    const grade = formData.get('grade') as string
    const pricePerKg = parseFloat(formData.get('pricePerKg') as string) || 0
    const minOrderKg = parseFloat(formData.get('minOrderKg') as string) || 0
    const availableKg = parseFloat(formData.get('availableKg') as string) || 0
    const harvestAt = formData.get('harvestAt') as string
    const freshnessHours = parseInt(formData.get('freshnessHours') as string) || 24
    const supportsDelivery = formData.get('supportsDelivery') === 'true'
    const supportsPickup = formData.get('supportsPickup') === 'true'
    const deliveryFee = parseFloat(formData.get('deliveryFee') as string) || 0
    const pickupLocation = formData.get('pickupLocation') as string
    const contactInfo = formData.get('contactInfo') as string
    const notes = formData.get('notes') as string
    const status = formData.get('status') as string
    
    // Handle photos
    const photos = formData.getAll('photos') as File[]
    const existingPhotos = formData.getAll('existingPhotos') as string[]

    // Check if listing exists and belongs to supplier
    const existingListing = await prisma.listing.findFirst({
      where: {
        id: params.id,
        supplier: {
          userId: session.user.id
        }
      }
    })

    if (!existingListing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
    }

    // Calculate new expiration time if harvest time changed
    let expiresAt = existingListing.expiresAt
    if (harvestAt) {
      const harvestDate = new Date(harvestAt)
      expiresAt = new Date(harvestDate.getTime() + (freshnessHours || existingListing.freshnessHours) * 60 * 60 * 1000)
    }

    // Update listing
    const updatedListing = await prisma.listing.update({
      where: { id: params.id },
      data: {
        grade,
        pricePerKg: pricePerKg ? Math.round(pricePerKg * 100) : undefined,
        minOrderKg,
        availableKg,
        harvestAt: harvestAt ? new Date(harvestAt) : undefined,
        freshnessHours,
        expiresAt,
        supportsDelivery,
        supportsPickup,
        deliveryFee: deliveryFee !== undefined ? Math.round(deliveryFee * 100) : undefined,
        pickupLocation,
        contactInfo,
        notes,
        status: status as 'AVAILABLE' | 'LOW_STOCK' | 'SOLD_OUT' | 'EXPIRED'
      },
      include: {
        species: true,
        photos: {
          orderBy: { ordering: 'asc' }
        }
      }
    })

    // Handle photo management
    if (existingPhotos.length > 0 || photos.length > 0) {
      // Remove photos that are not in the existingPhotos list
      await prisma.listingPhoto.deleteMany({
        where: {
          listingId: params.id,
          id: {
            notIn: existingPhotos
          }
        }
      })

      // Add new photos
      if (photos && photos.length > 0) {
        const { writeFile, mkdir } = await import('fs/promises')
        const { join } = await import('path')
        const { existsSync } = await import('fs')
        
        // Create uploads directory if it doesn't exist
        const uploadsDir = join(process.cwd(), 'public', 'uploads', 'listings', params.id)
        if (!existsSync(uploadsDir)) {
          await mkdir(uploadsDir, { recursive: true })
        }

        // Get current photo count for ordering
        const currentPhotoCount = await prisma.listingPhoto.count({
          where: { listingId: params.id }
        })

        // Process each new photo
        for (let i = 0; i < photos.length; i++) {
          const photo = photos[i]
          if (photo && photo.size > 0) {
            // Generate unique filename
            const timestamp = Date.now()
            const fileExtension = photo.name.split('.').pop()
            const filename = `listing_${params.id}_${timestamp}_${i}.${fileExtension}`
            const filePath = join(uploadsDir, filename)
            
            // Convert File to Buffer and save
            const bytes = await photo.arrayBuffer()
            const buffer = Buffer.from(bytes)
            await writeFile(filePath, buffer)
            
            // Save photo record to database
            await prisma.listingPhoto.create({
              data: {
                listingId: params.id,
                url: `/uploads/listings/${params.id}/${filename}`,
                ordering: currentPhotoCount + i,
                caption: `Photo ${currentPhotoCount + i + 1}`
              }
            })
          }
        }
      }
    }

    // Fetch the updated listing with photos
    const finalListing = await prisma.listing.findUnique({
      where: { id: params.id },
      include: {
        species: true,
        photos: {
          orderBy: { ordering: 'asc' }
        }
      }
    })

    return NextResponse.json({ listing: finalListing })
  } catch (error) {
    console.error('Error updating listing:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/supplier/listings/[id] - Delete a listing
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Check if listing exists and belongs to supplier
    const existingListing = await prisma.listing.findFirst({
      where: {
        id: params.id,
        supplier: {
          userId: session.user.id
        }
      }
    })

    if (!existingListing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
    }

    // Check if listing has active orders
    const activeOrders = await prisma.order.findFirst({
      where: {
        listingId: params.id,
        status: {
          in: ['REQUESTED', 'ACCEPTED', 'READY']
        }
      }
    })

    if (activeOrders) {
      return NextResponse.json({ 
        error: 'Cannot delete listing with active orders' 
      }, { status: 400 })
    }

    // Delete listing (photos will be cascade deleted)
    await prisma.listing.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: 'Listing deleted successfully' })
  } catch (error) {
    console.error('Error deleting listing:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
