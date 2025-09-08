import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/supplier/listings - Get all listings for the authenticated supplier or specific supplier for buyers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const rawParam = searchParams.get('supplierId') || searchParams.get('supplier') || searchParams.get('userId')
    
    // If a param is provided, this is a buyer request
    if (rawParam) {
      console.log('Buyer request param:', rawParam)

      // Resolve to supplierId: try by supplier.id first, then by supplier.userId
      let supplier = await prisma.supplier.findUnique({
        where: { id: rawParam },
        include: {
          user: {
            select: {
              businessName: true,
              address: true,
              city: true,
              province: true
            }
          },
          listings: {
            where: { status: 'AVAILABLE' },
            include: {
              species: true,
              photos: { orderBy: { ordering: 'asc' } }
            },
            orderBy: { createdAt: 'desc' }
          }
        }
      })

      if (!supplier) {
        // Try resolve by userId
        const byUser = await prisma.supplier.findUnique({ where: { userId: rawParam } })
        if (byUser) {
          supplier = await prisma.supplier.findUnique({
            where: { id: byUser.id },
            include: {
              user: {
                select: { businessName: true, address: true, city: true, province: true }
              },
              listings: {
                where: { status: 'AVAILABLE' },
                include: {
                  species: true,
                  photos: { orderBy: { ordering: 'asc' } }
                },
                orderBy: { createdAt: 'desc' }
              }
            }
          })
        }
      }

      console.log('Supplier found via param:', !!supplier)

      if (!supplier) {
        return NextResponse.json({ error: 'Supplier not found' }, { status: 404 })
      }

      if (supplier.listings.length === 0) {
        console.log('Supplier found but has no AVAILABLE listings')
        return NextResponse.json({ 
          listings: [],
          supplier: {
            id: supplier.id,
            businessName: supplier.user?.businessName || 'Unknown',
            address: supplier.user?.address || 'Unknown',
            city: supplier.user?.city || 'Unknown'
          }
        })
      }

      console.log('Returning listings:', supplier.listings.length)
      return NextResponse.json({ 
        listings: supplier.listings,
        supplier: {
          id: supplier.id,
          businessName: supplier.user?.businessName || 'Unknown',
          address: supplier.user?.address || 'Unknown',
          city: supplier.user?.city || 'Unknown'
        }
      })
    }

    // Otherwise, this is an authenticated supplier request
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPPLIER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get supplier profile
    const supplier = await prisma.supplier.findUnique({
      where: { userId: session.user.id },
      include: {
        listings: {
          include: {
            species: true,
            photos: { orderBy: { ordering: 'asc' } }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    })

    if (!supplier) {
      return NextResponse.json({ error: 'Supplier profile not found' }, { status: 404 })
    }

    return NextResponse.json({ listings: supplier.listings })
  } catch (error) {
    console.error('Error fetching supplier listings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/supplier/listings - Create a new listing
export async function POST(request: NextRequest) {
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
    const speciesId = formData.get('speciesId') as string
    const grade = formData.get('grade') as string
    const pricePerKg = parseFloat(formData.get('pricePerKg') as string) || 0
    const minOrderKg = parseFloat(formData.get('minOrderKg') as string) || 1
    const availableKg = parseFloat(formData.get('availableKg') as string) || 0
    const harvestAt = formData.get('harvestAt') as string
    const freshnessHours = parseInt(formData.get('freshnessHours') as string) || 24
    const supportsDelivery = formData.get('supportsDelivery') === 'true'
    const supportsPickup = formData.get('supportsPickup') !== 'false'
    const deliveryFee = parseFloat(formData.get('deliveryFee') as string) || 0
    const pickupLocation = formData.get('pickupLocation') as string
    const contactInfo = formData.get('contactInfo') as string
    const notes = formData.get('notes') as string
    
    // Handle photos
    const photos = formData.getAll('photos') as File[]

    // Validate required fields
    if (!speciesId || !pricePerKg || !availableKg || !harvestAt) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get supplier profile
    const supplier = await prisma.supplier.findUnique({
      where: { userId: session.user.id }
    })

    if (!supplier) {
      return NextResponse.json({ error: 'Supplier profile not found' }, { status: 404 })
    }

    // Calculate expiration time
    const harvestDate = new Date(harvestAt)
    const expiresAt = new Date(harvestDate.getTime() + (freshnessHours || 24) * 60 * 60 * 1000)

    // Create listing
    const listing = await prisma.listing.create({
      data: {
        supplierId: supplier.id,
        speciesId: parseInt(speciesId),
        grade,
        pricePerKg: Math.round(pricePerKg * 100), // Convert to centavos
        minOrderKg: minOrderKg || 1.0,
        availableKg,
        originalKg: availableKg,
        harvestAt: harvestDate,
        freshnessHours: freshnessHours || 24,
        expiresAt,
        supportsDelivery: supportsDelivery || false,
        supportsPickup: supportsPickup !== false, // Default to true
        deliveryFee: deliveryFee ? Math.round(deliveryFee * 100) : null,
        pickupLocation,
        contactInfo,
        notes,
        status: 'AVAILABLE'
      },
      include: {
        species: true,
        photos: true
      }
    })

    // Handle photo uploads if any
    if (photos && photos.length > 0) {
      const { writeFile, mkdir } = await import('fs/promises')
      const { join } = await import('path')
      const { existsSync } = await import('fs')
      
      // Create uploads directory if it doesn't exist
      const uploadsDir = join(process.cwd(), 'public', 'uploads', 'listings', listing.id)
      if (!existsSync(uploadsDir)) {
        await mkdir(uploadsDir, { recursive: true })
      }

      // Process each photo
      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i]
        if (photo && photo.size > 0) {
          // Generate unique filename
          const timestamp = Date.now()
          const fileExtension = photo.name.split('.').pop()
          const filename = `listing_${listing.id}_${timestamp}_${i}.${fileExtension}`
          const filePath = join(uploadsDir, filename)
          
          // Convert File to Buffer and save
          const bytes = await photo.arrayBuffer()
          const buffer = Buffer.from(bytes)
          await writeFile(filePath, buffer)
          
          // Save photo record to database
          await prisma.listingPhoto.create({
            data: {
              listingId: listing.id,
              url: `/uploads/listings/${listing.id}/${filename}`,
              ordering: i,
              caption: `Photo ${i + 1}`
            }
          })
        }
      }
    }

    return NextResponse.json({ listing }, { status: 201 })
  } catch (error) {
    console.error('Error creating listing:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
