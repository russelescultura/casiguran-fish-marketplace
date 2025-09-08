'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Star, Clock, CheckCircle, Package, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Rating, RatingDisplay, RatingForm } from '@/components/ui/rating'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import toast from 'react-hot-toast'

interface RatableOrder {
  id: string
  qtyKg: number
  totalAmount: number
  completedAt: string
  supplier: {
    id: string
    user: {
      name: string
      businessName: string
      image?: string
    }
  }
  listing: {
    species: {
      name: string
    }
  }
}

interface RecentlyRatedOrder extends RatableOrder {
  review: {
    rating: number
    comment: string
    createdAt: string
  }
}

export default function RatingsPage() {
  const { data: session } = useSession()
  const [ratableOrders, setRatableOrders] = useState<RatableOrder[]>([])
  const [recentlyRatedOrders, setRecentlyRatedOrders] = useState<RecentlyRatedOrder[]>([])
  const [selectedOrder, setSelectedOrder] = useState<RatableOrder | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (session?.user) {
      fetchRatableOrders()
    }
  }, [session?.user])

  const fetchRatableOrders = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/buyer/ratable-orders')
      if (response.ok) {
        const data = await response.json()
        setRatableOrders(data.ratableOrders)
        setRecentlyRatedOrders(data.recentlyRatedOrders)
      } else {
        toast.error('Failed to load orders')
      }
    } catch (error) {
      console.error('Error fetching ratable orders:', error)
      toast.error('Failed to load orders')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmitRating = async (rating: number, comment: string) => {
    if (!selectedOrder) return

    try {
      setIsSubmitting(true)
      const response = await fetch('/api/ratings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          rating,
          comment
        })
      })

      if (response.ok) {
        toast.success('Rating submitted successfully!')
        setSelectedOrder(null)
        fetchRatableOrders() // Refresh the list
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to submit rating')
      }
    } catch (error) {
      console.error('Error submitting rating:', error)
      toast.error('Failed to submit rating')
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const formatPrice = (amount: number) => {
    return `₱${(amount / 100).toLocaleString()}`
  }

  if (isLoading) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="px-3 sm:px-4 lg:px-6">
                <div className="max-w-7xl mx-auto w-full">
                  <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                      <p className="text-gray-600">Loading ratings...</p>
                    </div>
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
            <div className="px-3 sm:px-4 lg:px-6">
              <div className="max-w-7xl mx-auto w-full">
                <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="mb-4 sm:mb-6">
                <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Rate Your Orders</h1>
                <p className="text-sm text-gray-600 mt-1 sm:text-base sm:mt-2">
                  Share your experience with suppliers to help others make informed decisions
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Ratable Orders */}
                <div>
                  <Card>
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="flex items-center text-lg sm:text-xl">
                        <Clock className="h-4 w-4 mr-2 text-orange-500 sm:h-5 sm:w-5" />
                        Orders to Rate ({ratableOrders.length})
                      </CardTitle>
                      <CardDescription className="text-sm sm:text-base">
                        Rate your completed orders to help other buyers
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 pt-0">
                      {ratableOrders.length > 0 ? (
                        <div className="space-y-3 sm:space-y-4">
                          {ratableOrders.map((order) => (
                            <div
                              key={order.id}
                              className="p-3 sm:p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center space-x-2 sm:space-x-3 mb-2">
                                    {order.supplier.user.image ? (
                                      <img
                                        src={order.supplier.user.image}
                                        alt={order.supplier.user.businessName}
                                        className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-200 rounded-full flex items-center justify-center">
                                        <User className="h-4 w-4 sm:h-5 sm:w-5 text-gray-500" />
                                      </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <h3 className="font-medium text-gray-900 text-sm sm:text-base truncate">
                                        {order.supplier.user.businessName || order.supplier.user.name}
                                      </h3>
                                      <p className="text-xs sm:text-sm text-gray-600 truncate">
                                        {order.listing.species.name} • {order.qtyKg}kg
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs sm:text-sm text-gray-600 mb-3 gap-1 sm:gap-0">
                                    <span>Completed: {formatDate(order.completedAt)}</span>
                                    <span className="font-medium">{formatPrice(order.totalAmount)}</span>
                                  </div>
                                  <Button
                                    onClick={() => setSelectedOrder(order)}
                                    size="sm"
                                    className="w-full text-xs sm:text-sm h-8 sm:h-9"
                                  >
                                    <Star className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                                    <span className="hidden sm:inline">Rate This Order</span>
                                    <span className="sm:hidden">Rate</span>
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-6 sm:py-8 text-gray-500">
                          <Package className="h-8 w-8 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 text-gray-300" />
                          <p className="text-base sm:text-lg font-medium">No orders to rate</p>
                          <p className="text-xs sm:text-sm">Complete some orders to rate suppliers</p>
                        </div>
                      )}
              </CardContent>
            </Card>
          </div>

                {/* Recently Rated Orders */}
                <div>
                  <Card>
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="flex items-center text-lg sm:text-xl">
                        <CheckCircle className="h-4 w-4 mr-2 text-green-500 sm:h-5 sm:w-5" />
                        Recently Rated ({recentlyRatedOrders.length})
                      </CardTitle>
                      <CardDescription className="text-sm sm:text-base">
                        Your recent ratings and reviews
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 pt-0">
                      {recentlyRatedOrders.length > 0 ? (
                        <div className="space-y-3 sm:space-y-4">
                          {recentlyRatedOrders.map((order) => (
                            <div
                              key={order.id}
                              className="p-3 sm:p-4 border border-gray-200 rounded-lg"
                            >
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0">
                                  {order.supplier.user.image ? (
                                    <img
                                      src={order.supplier.user.image}
                                      alt={order.supplier.user.businessName}
                                      className="w-6 h-6 sm:w-8 sm:h-8 rounded-full object-cover flex-shrink-0"
                                    />
                                  ) : (
                                    <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                                      <User className="h-3 w-3 sm:h-4 sm:w-4 text-gray-500" />
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate">
                                      {order.supplier.user.businessName || order.supplier.user.name}
                                    </h4>
                                    <p className="text-xs sm:text-sm text-gray-600 truncate">
                                      {order.listing.species.name}
                                    </p>
                                  </div>
                                </div>
                                <Badge variant="outline" className="text-xs flex-shrink-0">
                                  Rated
                                </Badge>
                              </div>
                              
                              <div className="mb-2">
                                <RatingDisplay
                                  rating={order.review.rating}
                                  showCount={false}
                                  size="sm"
                                />
                              </div>
                              
                              {order.review.comment && (
                                <p className="text-xs sm:text-sm text-gray-600 mb-2 line-clamp-2">
                                  "{order.review.comment}"
                                </p>
                              )}
                              
                              <p className="text-xs text-gray-500">
                                Rated on {formatDate(order.review.createdAt)}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-6 sm:py-8 text-gray-500">
                          <Star className="h-8 w-8 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 text-gray-300" />
                          <p className="text-base sm:text-lg font-medium">No ratings yet</p>
                          <p className="text-xs sm:text-sm">Rate your completed orders to see them here</p>
                        </div>
                      )}
              </CardContent>
            </Card>
          </div>
        </div>

                {/* Rating Modal */}
                {selectedOrder && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-3 sm:p-4 z-50">
                    <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
                      <div className="p-4 sm:p-6">
                        <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Rate Your Order</h2>
                        
                        <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-2 sm:space-x-3 mb-2">
                            {selectedOrder.supplier.user.image ? (
                              <img
                                src={selectedOrder.supplier.user.image}
                                alt={selectedOrder.supplier.user.businessName}
                                className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-200 rounded-full flex items-center justify-center">
                                <User className="h-4 w-4 sm:h-5 sm:w-5 text-gray-500" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium text-sm sm:text-base truncate">
                                {selectedOrder.supplier.user.businessName || selectedOrder.supplier.user.name}
                              </h3>
                              <p className="text-xs sm:text-sm text-gray-600 truncate">
                                {selectedOrder.listing.species.name} • {selectedOrder.qtyKg}kg
                              </p>
                            </div>
                          </div>
                          <p className="text-xs sm:text-sm text-gray-600">
                            Completed on {formatDate(selectedOrder.completedAt)}
                          </p>
                        </div>

                        <RatingForm
                          onSubmit={handleSubmitRating}
                          onCancel={() => setSelectedOrder(null)}
                          isLoading={isSubmitting}
                        />
                      </div>
                    </div>
                  </div>
                )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
