'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Star, User, TrendingUp, Award, MessageSquare } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { RatingDisplay } from '@/components/ui/rating'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import toast from 'react-hot-toast'

interface Review {
  id: string
  rating: number
  comment: string
  createdAt: string
  author: {
    id: string
    name: string
    image?: string
  }
  order: {
    id: string
    listing: {
      species: {
        name: string
      }
    }
  }
}

interface SupplierStats {
  avgRating: number
  totalReviews: number
  ratingDistribution: {
    5: number
    4: number
    3: number
    2: number
    1: number
  }
}

export default function SupplierRatingsPage() {
  const { data: session } = useSession()
  const [reviews, setReviews] = useState<Review[]>([])
  const [stats, setStats] = useState<SupplierStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (session?.user) {
      fetchRatings()
    }
  }, [session?.user])

  const fetchRatings = async () => {
    try {
      setIsLoading(true)
      
      // Get supplier ID
      const supplierResponse = await fetch('/api/supplier/profile')
      if (!supplierResponse.ok) {
        toast.error('Failed to load supplier profile')
        return
      }
      
      const supplierData = await supplierResponse.json()
      const supplierId = supplierData.supplier.id

      // Get ratings
      const response = await fetch(`/api/ratings?supplierId=${supplierId}`)
      if (response.ok) {
        const data = await response.json()
        setReviews(data.reviews)
        setStats({
          avgRating: data.supplier.avgRating,
          totalReviews: data.supplier.totalReviews,
          ratingDistribution: data.ratingDistribution
        })
      } else {
        toast.error('Failed to load ratings')
      }
    } catch (error) {
      console.error('Error fetching ratings:', error)
      toast.error('Failed to load ratings')
    } finally {
      setIsLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getRatingPercentage = (count: number) => {
    if (!stats || stats.totalReviews === 0) return 0
    return Math.round((count / stats.totalReviews) * 100)
  }

  if (isLoading) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="px-4 lg:px-6">
                <div className="flex items-center justify-center h-64">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600 text-sm sm:text-base">Loading ratings...</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  return (
    <SidebarProvider>
      <FishMartSidebar variant="inset" />
      <SidebarInset>
        <FishMartHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="px-4 lg:px-6">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                {/* Header - Mobile First */}
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-2">
                      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Your Ratings</h1>
                      <p className="text-gray-600 text-sm sm:text-base">
                        See what buyers are saying about your service
                      </p>
                    </div>
                  </div>
                </div>

                {/* Stats Grid - Mobile First */}
                {stats && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
                    {/* Overall Rating */}
                    <Card className="sm:col-span-2 lg:col-span-1">
                      <CardContent className="p-4 sm:p-6">
                        <div className="text-center">
                          <div className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
                            {stats.avgRating.toFixed(1)}
                          </div>
                          <RatingDisplay
                            rating={stats.avgRating}
                            totalReviews={stats.totalReviews}
                            size="lg"
                          />
                          <p className="text-xs sm:text-sm text-gray-600 mt-2">
                            Based on {stats.totalReviews} review{stats.totalReviews !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Rating Distribution */}
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base sm:text-lg">Rating Breakdown</CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 sm:p-6">
                        <div className="space-y-2 sm:space-y-3">
                          {[5, 4, 3, 2, 1].map((rating) => (
                            <div key={rating} className="flex items-center space-x-2 sm:space-x-3">
                              <div className="flex items-center space-x-1 w-6 sm:w-8">
                                <Star className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-400 fill-yellow-400" />
                                <span className="text-xs sm:text-sm font-medium">{rating}</span>
                              </div>
                              <div className="flex-1 bg-gray-200 rounded-full h-1.5 sm:h-2">
                                <div
                                  className="bg-yellow-400 h-1.5 sm:h-2 rounded-full"
                                  style={{ width: `${getRatingPercentage(stats.ratingDistribution[rating as keyof typeof stats.ratingDistribution])}%` }}
                                />
                              </div>
                              <span className="text-xs sm:text-sm text-gray-600 w-6 sm:w-8">
                                {stats.ratingDistribution[rating as keyof typeof stats.ratingDistribution]}
                              </span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Quick Stats */}
                    <Card>
                      <CardContent className="p-4 sm:p-6">
                        <div className="space-y-3 sm:space-y-4">
                          <div className="flex items-center space-x-2 sm:space-x-3">
                            <div className="p-1.5 sm:p-2 bg-blue-100 rounded-lg">
                              <Award className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                            </div>
                            <div>
                              <p className="text-xs sm:text-sm font-medium text-gray-600">Average Rating</p>
                              <p className="text-lg sm:text-xl font-bold text-gray-900">{stats.avgRating.toFixed(1)}/5</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2 sm:space-x-3">
                            <div className="p-1.5 sm:p-2 bg-green-100 rounded-lg">
                              <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                            </div>
                            <div>
                              <p className="text-xs sm:text-sm font-medium text-gray-600">Total Reviews</p>
                              <p className="text-lg sm:text-xl font-bold text-gray-900">{stats.totalReviews}</p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2 sm:space-x-3">
                            <div className="p-1.5 sm:p-2 bg-purple-100 rounded-lg">
                              <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
                            </div>
                            <div>
                              <p className="text-xs sm:text-sm font-medium text-gray-600">5-Star Reviews</p>
                              <p className="text-lg sm:text-xl font-bold text-gray-900">
                                {getRatingPercentage(stats.ratingDistribution[5])}%
                              </p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Reviews List - Mobile First */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base sm:text-lg">Recent Reviews</CardTitle>
                    <CardDescription className="text-sm">
                      Latest feedback from your customers
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6">
                    {reviews.length > 0 ? (
                      <div className="space-y-4 sm:space-y-6">
                        {reviews.map((review) => (
                          <div key={review.id} className="border-b border-gray-200 pb-4 sm:pb-6 last:border-b-0">
                            <div className="flex items-start space-x-3 sm:space-x-4">
                              {review.author.image ? (
                                <img
                                  src={review.author.image}
                                  alt={review.author.name}
                                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover flex-shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                                  <User className="h-4 w-4 sm:h-5 sm:w-5 text-gray-500" />
                                </div>
                              )}
                              
                              <div className="flex-1 min-w-0">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2 gap-2">
                                  <div className="min-w-0">
                                    <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate">
                                      {review.author.name}
                                    </h4>
                                    <p className="text-xs sm:text-sm text-gray-600 truncate">
                                      {review.order.listing.species.name}
                                    </p>
                                  </div>
                                  <div className="flex items-center justify-between sm:justify-end gap-2">
                                    <RatingDisplay
                                      rating={review.rating}
                                      showCount={false}
                                      size="sm"
                                    />
                                    <p className="text-xs text-gray-500">
                                      {formatDate(review.createdAt)}
                                    </p>
                                  </div>
                                </div>
                                
                                {review.comment && (
                                  <p className="text-gray-700 text-xs sm:text-sm leading-relaxed">
                                    "{review.comment}"
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 sm:py-12 text-gray-500">
                        <Star className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 text-gray-300" />
                        <p className="text-base sm:text-lg font-medium">No reviews yet</p>
                        <p className="text-xs sm:text-sm">Complete some orders to start receiving ratings</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
