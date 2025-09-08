import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/orders - Create a new order
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { listingId, supplierId, quantity, deliveryMethod, deliveryAddress, notes, paymentMethod } = body

    // Validate required fields
    if (!listingId || !supplierId || !quantity || !deliveryMethod || !paymentMethod) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check if user is a buyer
    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Only buyers can place orders' }, { status: 403 })
    }

    // Get or create buyer record
    let buyer = await prisma.buyer.findUnique({
      where: { userId: session.user.id }
    })

    if (!buyer) {
      // Create buyer profile if it doesn't exist
      buyer = await prisma.buyer.create({
        data: {
          userId: session.user.id
        }
      })
    }

    // Get listing to validate availability and price
    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      include: {
        supplier: true,
        species: true
      }
    })

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
    }

    if (listing.status !== 'AVAILABLE') {
      return NextResponse.json({ error: 'Listing is not available' }, { status: 400 })
    }

    if (quantity > listing.availableKg) {
      return NextResponse.json({ error: 'Requested quantity exceeds available stock' }, { status: 400 })
    }

    // Calculate total amount (price in centavos * quantity)
    const totalAmount = listing.pricePerKg * quantity

    // Create the order
    const order = await prisma.order.create({
      data: {
        buyerId: buyer.id,
        supplierId: supplierId,
        listingId: listingId,
        qtyKg: quantity,
        pricePerKg: listing.pricePerKg,
        totalAmount: totalAmount,
        method: deliveryMethod as any,
        deliveryAddress: deliveryMethod === 'DELIVERY' ? deliveryAddress : null,
        buyerNotes: notes || null,
        paymentMethod: paymentMethod,
        requestedAt: new Date()
      },
      include: {
        listing: {
          include: {
            species: true,
            supplier: {
              include: {
                user: true
              }
            }
          }
        },
        buyer: {
          include: {
            user: true
          }
        },
        supplier: {
          include: {
            user: true
          }
        }
      }
    })

    // Update listing available quantity
    await prisma.listing.update({
      where: { id: listingId },
      data: {
        availableKg: listing.availableKg - quantity,
        status: listing.availableKg - quantity <= 0 ? 'SOLD_OUT' : 
               listing.availableKg - quantity <= listing.originalKg * 0.2 ? 'LOW_STOCK' : 'AVAILABLE'
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Order created successfully',
      order: {
        id: order.id,
        status: order.status,
        qtyKg: order.qtyKg,
        totalAmount: order.totalAmount,
        method: order.method,
        createdAt: order.createdAt,
        listing: {
          title: `${order.listing.species.name} - ${order.listing.grade || 'Standard'} Grade`,
          price: order.listing.pricePerKg / 100
        },
        supplier: {
          businessName: order.supplier.user.businessName || order.supplier.user.name
        }
      }
    })

  } catch (error) {
    console.error('Error creating order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// GET /api/orders - Get orders for the current user
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get orders based on user role
    if (session.user.role === 'BUYER') {
      const buyer = await prisma.buyer.findUnique({
        where: { userId: session.user.id }
      })

      if (!buyer) {
        return NextResponse.json({ error: 'Buyer profile not found' }, { status: 404 })
      }

      const orders = await prisma.order.findMany({
        where: { buyerId: buyer.id },
        include: {
          listing: {
            include: {
              species: true
            }
          },
          supplier: {
            include: {
              user: true
            }
          },
          buyer: {
            include: {
              user: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })

      // Transform the data to match frontend expectations
      const transformedOrders = orders.map((order: any) => ({
        id: order.id,
        status: order.status,
        qtyKg: order.qtyKg,
        totalAmount: order.totalAmount,
        method: order.method,
        deliveryAddress: order.deliveryAddress,
        buyerNotes: order.buyerNotes,
        paymentMethod: order.paymentMethod,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        listing: {
          title: `${order.listing.species.name} - ${order.listing.grade || 'Standard'} Grade`,
          price: order.listing.pricePerKg / 100,
          grade: order.listing.grade,
          species: order.listing.species.name
        },
        supplier: {
          businessName: order.supplier.user.businessName || order.supplier.user.name,
          address: order.supplier.address,
          city: order.supplier.city,
          province: order.supplier.province
        },
        buyer: {
          name: order.buyer.user.name,
          email: order.buyer.user.email
        }
      }))

      return NextResponse.json({ orders: transformedOrders })
    } else if (session.user.role === 'SUPPLIER') {
      const supplier = await prisma.supplier.findUnique({
        where: { userId: session.user.id }
      })

      if (!supplier) {
        return NextResponse.json({ error: 'Supplier profile not found' }, { status: 404 })
      }

      const orders = await prisma.order.findMany({
        where: { supplierId: supplier.id },
        include: {
          listing: {
            include: {
              species: true
            }
          },
          buyer: {
            include: {
              user: true
            }
          },
          supplier: {
            include: {
              user: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })

      // Transform the data to match frontend expectations
      const transformedOrders = orders.map((order: any) => ({
        id: order.id,
        status: order.status,
        qtyKg: order.qtyKg,
        totalAmount: order.totalAmount,
        method: order.method,
        deliveryAddress: order.deliveryAddress,
        buyerNotes: order.buyerNotes,
        paymentMethod: order.paymentMethod,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        listing: {
          title: `${order.listing.species.name} - ${order.listing.grade || 'Standard'} Grade`,
          price: order.listing.pricePerKg / 100,
          grade: order.listing.grade,
          species: order.listing.species.name
        },
        supplier: {
          businessName: order.supplier.user.businessName || order.supplier.user.name,
          address: order.supplier.address,
          city: order.supplier.city,
          province: order.supplier.province
        },
        buyer: {
          name: order.buyer.user.name,
          email: order.buyer.user.email
        }
      }))

      return NextResponse.json({ orders: transformedOrders })
    }

    return NextResponse.json({ error: 'Invalid user role' }, { status: 400 })

  } catch (error) {
    console.error('Error fetching orders:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
