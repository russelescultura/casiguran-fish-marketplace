import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/ratings - Get ratings for a supplier
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const supplierId = searchParams.get('supplierId')

    if (!supplierId) {
      return NextResponse.json({ error: 'Missing supplierId parameter' }, { status: 400 })
    }

    // Get supplier's ratings
    const reviews = await prisma.review.findMany({
      where: { supplierId },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        order: {
          select: {
            id: true,
            listing: {
              select: {
                species: {
                  select: {
                    name: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    })

    // Get supplier's average rating and total reviews
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
      select: {
        avgRating: true,
        totalReviews: true,
        user: {
          select: {
            name: true,
            businessName: true
          }
        }
      }
    })

    if (!supplier) {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 })
    }

    // Calculate rating distribution
    const ratingDistribution = {
      5: reviews.filter((r: any) => r.rating === 5).length,
      4: reviews.filter((r: any) => r.rating === 4).length,
      3: reviews.filter((r: any) => r.rating === 3).length,
      2: reviews.filter((r: any) => r.rating === 2).length,
      1: reviews.filter((r: any) => r.rating === 1).length
    }

    return NextResponse.json({
      success: true,
      supplier: {
        id: supplierId,
        name: supplier.user.businessName || supplier.user.name,
        avgRating: supplier.avgRating,
        totalReviews: supplier.totalReviews
      },
      reviews: reviews,
      ratingDistribution: ratingDistribution
    }, { status: 200 })
  } catch (error) {
    console.error('Error fetching ratings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/ratings - Create a new rating
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'BUYER') {
      return NextResponse.json({ error: 'Only buyers can rate suppliers' }, { status: 403 })
    }

    const { orderId, rating, comment, imageUrls } = await request.json()

    if (!orderId || !rating) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })
    }

    // Verify the order exists and belongs to the buyer
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        buyer: true,
        supplier: true,
        listing: {
          include: {
            species: true
          }
        }
      }
    })

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    if (order.buyer.userId !== session.user.id) {
      return NextResponse.json({ error: 'You can only rate your own orders' }, { status: 403 })
    }

    if (order.status !== 'COMPLETED') {
      return NextResponse.json({ error: 'You can only rate completed orders' }, { status: 400 })
    }

    // Check if review already exists
    const existingReview = await prisma.review.findUnique({
      where: { orderId }
    })

    if (existingReview) {
      return NextResponse.json({ error: 'You have already rated this order' }, { status: 400 })
    }

    // Create the review
    const review = await prisma.review.create({
      data: {
        orderId,
        rating,
        comment: comment || null,
        authorId: session.user.id,
        supplierId: order.supplierId,
        targetId: order.supplier.userId,
        imageUrls: imageUrls ? JSON.stringify(imageUrls) : null
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    })

    // Update supplier's average rating and total reviews
    const allReviews = await prisma.review.findMany({
      where: { supplierId: order.supplierId },
      select: { rating: true }
    })

    const avgRating = allReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / allReviews.length
    const totalReviews = allReviews.length

    await prisma.supplier.update({
      where: { id: order.supplierId },
      data: {
        avgRating: Math.round(avgRating * 10) / 10, // Round to 1 decimal place
        totalReviews: totalReviews
      }
    })

    // Create notification for supplier
    try {
      await prisma.notification.create({
        data: {
          userId: order.supplier.userId,
          type: 'rating',
          title: 'New Rating Received',
          message: `You received a ${rating}-star rating from ${session.user.name} for your ${order.listing.species.name} order.`,
          data: JSON.stringify({
            reviewId: review.id,
            orderId: order.id,
            rating: rating,
            buyerName: session.user.name,
            actionUrl: `/supplier/ratings`
          })
        }
      })
    } catch (error) {
      console.error('Error creating rating notification:', error)
    }

    return NextResponse.json({
      success: true,
      review: review,
      message: 'Rating submitted successfully'
    })
  } catch (error) {
    console.error('Error creating rating:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
