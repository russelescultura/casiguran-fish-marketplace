'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MapPin, Star, Phone, MessageSquare, ShoppingCart, Package, Clock, Truck, User } from 'lucide-react'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import toast from 'react-hot-toast'

interface Species {
  id: string
  name: string
  slug: string
}

interface Listing {
  id: string
  species: Species
  grade: string
  pricePerKg: number
  minOrderKg: number
  availableKg: number
  status: string
  freshnessHours: number
  notes?: string
  harvestAt: string
  supportsDelivery: boolean
  supportsPickup: boolean
  deliveryFee?: number
  pickupLocation?: string
  photos: Array<{
    id: string
    url: string
    caption?: string
    ordering: number
  }>
  createdAt: string
  supplier: {
    id: string
    user: {
      id: string
    }
    businessName: string
    address: string
    city: string
    province: string
    verified: boolean
    avgRating: number
    totalReviews: number
    profileImage?: string
  }
}

export default function Page() {
  const params = useParams()
  const router = useRouter()
  const listingId = params?.id as string
  
  const [listing, setListing] = useState<Listing | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0)

  useEffect(() => {
    if (listingId) {
      fetchListing()
    }
  }, [listingId])

  const fetchListing = async () => {
    try {
      const response = await fetch(`/api/listings/${listingId}`)
      
      if (response.ok) {
        const data = await response.json()
        setListing(data.listing)
      } else {
        toast.error('Failed to load listing')
      }
    } catch (error) {
      console.error('Error fetching listing:', error)
      toast.error('Failed to load listing')
    } finally {
      setIsLoading(false)
    }
  }

  const handleContactSupplier = () => {
    if (listing) {
      // Use the user ID from the supplier, not the supplier record ID
      const supplierUserId = listing.supplier.user?.id || listing.supplier.id
      router.push(`/messages?supplier=${supplierUserId}&listing=${listing.id}`)
    }
  }

  const handlePlaceOrder = () => {
    if (listing) {
      router.push(`/orders/new?listing=${listing.id}`)
    }
  }

  const handleViewSupplierListings = () => {
    if (listing) {
      router.push(`/supplier/listings?supplier=${listing.supplier.id}`)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Available</Badge>
      case 'LOW_STOCK':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Low Stock</Badge>
      case 'SOLD_OUT':
        return <Badge variant="secondary" className="bg-red-100 text-red-800">Sold Out</Badge>
      case 'EXPIRED':
        return <Badge variant="secondary" className="bg-gray-100 text-gray-800">Expired</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const getFreshnessBadge = (freshnessHours: number) => {
    if (freshnessHours <= 6) {
      return <Badge variant="default" className="bg-green-100 text-green-800">≤ 6h</Badge>
    } else if (freshnessHours <= 12) {
      return <Badge variant="secondary" className="bg-blue-100 text-blue-800">≤ 12h</Badge>
    } else if (freshnessHours <= 24) {
      return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">≤ 24h</Badge>
    } else {
      return <Badge variant="outline">≤ {freshnessHours}h</Badge>
    }
  }

  const formatPrice = (amount: number) => {
    return `₱${(amount / 100).toLocaleString()}` // Convert from centavos
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  if (isLoading) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-4 text-gray-600">Loading listing details...</p>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (!listing) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                <div className="text-center py-12">
                  <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium text-gray-900">Listing not found</p>
                  <p className="text-sm text-gray-600 mt-2">The listing you're looking for doesn't exist or has been removed.</p>
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => router.push('/listings')}
                  >
                    Back to Listings
                  </Button>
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
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Listing Header */}
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-3xl font-bold text-gray-900">
                      {listing.species.name}
                    </CardTitle>
                    <CardDescription className="flex items-center space-x-2 mt-2">
                      {getStatusBadge(listing.status)}
                      {getFreshnessBadge(listing.freshnessHours)}
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-green-600">
                      {formatPrice(listing.pricePerKg)}
                    </p>
                    <p className="text-sm text-gray-500">per kg</p>
                  </div>
                </div>
              </CardHeader>
            </Card>

            {/* Photos */}
            {listing.photos && listing.photos.length > 0 && (
              <Card>
                <CardContent className="p-6">
                  <div className="relative">
                    <img
                      src={listing.photos[currentPhotoIndex].url}
                      alt={listing.photos[currentPhotoIndex].caption || `${listing.species.name} photo`}
                      className="w-full h-96 object-cover rounded-lg"
                    />
                    
                    {/* Photo Navigation */}
                    {listing.photos.length > 1 && (
                      <>
                        <button
                          className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-60 hover:bg-opacity-80 text-white p-3 rounded-full transition-all duration-200"
                          onClick={() => setCurrentPhotoIndex(prev => prev === 0 ? listing.photos.length - 1 : prev - 1)}
                        >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                          </svg>
                        </button>
                        <button
                          className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-60 hover:bg-opacity-80 text-white p-3 rounded-full transition-all duration-200"
                          onClick={() => setCurrentPhotoIndex(prev => prev === listing.photos.length - 1 ? 0 : prev + 1)}
                        >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                        
                        {/* Photo Counter */}
                        <div className="absolute top-4 right-4 bg-black bg-opacity-60 text-white px-3 py-1 rounded-full text-sm">
                          {currentPhotoIndex + 1} of {listing.photos.length}
                        </div>
                      </>
                    )}
                  </div>
                  
                  {/* Photo Thumbnails */}
                  {listing.photos.length > 1 && (
                    <div className="flex space-x-2 mt-4 overflow-x-auto">
                      {listing.photos.map((photo, index) => (
                        <button
                          key={photo.id}
                          onClick={() => setCurrentPhotoIndex(index)}
                          className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                            index === currentPhotoIndex ? 'border-blue-500' : 'border-gray-200'
                          }`}
                        >
                          <img
                            src={photo.url}
                            alt={photo.caption || `Photo ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Listing Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-semibold">Product Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm font-medium text-gray-600">Grade</span>
                    <p className="text-gray-900">Grade {listing.grade || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">Available</span>
                    <p className="text-gray-900">{listing.availableKg} kg</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">Min Order</span>
                    <p className="text-gray-900">{listing.minOrderKg} kg</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-600">Harvest Date</span>
                    <p className="text-gray-900">{formatDate(listing.harvestAt)}</p>
                  </div>
                </div>
                
                {listing.notes && (
                  <div>
                    <span className="text-sm font-medium text-gray-600">Description</span>
                    <p className="text-gray-900 mt-1">{listing.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Delivery & Pickup Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-semibold">Delivery & Pickup</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Truck className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium text-gray-600">Delivery</span>
                    <Badge variant={listing.supportsDelivery ? "default" : "secondary"}>
                      {listing.supportsDelivery ? 'Available' : 'Not Available'}
                    </Badge>
                  </div>
                  <div className="flex items-center space-x-2">
                    <User className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium text-gray-600">Pickup</span>
                    <Badge variant={listing.supportsPickup ? "default" : "secondary"}>
                      {listing.supportsPickup ? 'Available' : 'Not Available'}
                    </Badge>
                  </div>
                </div>
                
                {listing.supportsDelivery && listing.deliveryFee && (
                  <div>
                    <span className="text-sm font-medium text-gray-600">Delivery Fee</span>
                    <p className="text-gray-900">{formatPrice(listing.deliveryFee)}</p>
                  </div>
                )}
                
                {listing.supportsPickup && listing.pickupLocation && (
                  <div>
                    <span className="text-sm font-medium text-gray-600">Pickup Location</span>
                    <p className="text-gray-900">{listing.pickupLocation}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Supplier Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-semibold">Supplier Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-3">
                  {listing.supplier.profileImage ? (
                    <img
                      src={listing.supplier.profileImage}
                      alt={listing.supplier.businessName}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                      <User className="h-6 w-6 text-gray-400" />
                    </div>
                  )}
                  <div>
                    <h3 className="font-medium text-gray-900">{listing.supplier.businessName}</h3>
                    <div className="flex items-center space-x-2">
                      <Star className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm text-gray-600">
                        {listing.supplier.avgRating.toFixed(1)} ({listing.supplier.totalReviews} reviews)
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <MapPin className="h-4 w-4" />
                  <span>{listing.supplier.address}, {listing.supplier.city}, {listing.supplier.province}</span>
                </div>
                
                {listing.supplier.verified && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    ✓ Verified Supplier
                  </Badge>
                )}
                
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={handleViewSupplierListings}
                  >
                    <Package className="h-4 w-4 mr-2" />
                    View All Listings
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <Card>
              <CardContent className="p-6">
                <div className="space-y-3">
                  <Button
                    variant="default"
                    className="w-full"
                    onClick={handlePlaceOrder}
                    disabled={listing.status !== 'AVAILABLE'}
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Place Order
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleContactSupplier}
                  >
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Message Supplier
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleContactSupplier}
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Contact Supplier
                  </Button>
                </div>
              </CardContent>
            </Card>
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