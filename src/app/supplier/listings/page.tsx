'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Plus, Edit, Trash2, Eye, Package, TrendingUp, Star, MapPin, Phone, MessageSquare, ShoppingCart, Fish } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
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
  photos: Array<{
    id: string
    url: string
    caption?: string
    ordering: number
  }>
  createdAt: string
}

interface Supplier {
  id: string
  businessName: string
  address: string
  city: string
  province: string
  verified: boolean
  avgRating: number
  totalReviews: number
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

export default function SupplierListingsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supplierId = searchParams?.get('supplier') || null
  const isBuyerView = !!supplierId
  
  const [listings, setListings] = useState<Listing[]>([])
  const [supplier, setSupplier] = useState<Supplier | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [supplierId])

  const fetchData = async () => {
    try {
      if (isBuyerView) {
        console.log('Fetching data for buyer view, supplier ID:', supplierId)
        
        // Buyer view: fetch supplier's listings and profile
        const [listingsRes, supplierRes] = await Promise.all([
          fetch(`/api/supplier/listings?supplierId=${supplierId}`),
          fetch(`/api/supplier/profile/${supplierId}`)
        ])

        console.log('Listings response status:', listingsRes.status)
        console.log('Supplier response status:', supplierRes.status)

        if (listingsRes.ok) {
          const data = await listingsRes.json()
          console.log('Listings data:', data)
          setListings(data.listings || [])
          // If the API returns supplier info, use it
          if (data.supplier && !supplier) {
            setSupplier(data.supplier)
          }
        } else {
          console.error('Listings response not ok:', listingsRes.status, listingsRes.statusText)
        }

        if (supplierRes.ok) {
          const data = await supplierRes.json()
          console.log('Supplier data:', data)
          setSupplier(data.supplier)
        } else {
          console.error('Supplier response not ok:', supplierRes.status, supplierRes.statusText)
        }
      } else {
        // Supplier view: fetch own listings and dashboard
        const [listingsRes, supplierRes] = await Promise.all([
          fetch('/api/supplier/listings'),
          fetch('/api/supplier/dashboard')
        ])

        if (listingsRes.ok) {
          const data = await listingsRes.json()
          setListings(data.listings)
        }

        if (supplierRes.ok) {
          const data = await supplierRes.json()
          setSupplier(data.stats)
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      toast.error('Failed to load data')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (listingId: string, listingName: string) => {
    if (!confirm(`Are you sure you want to delete "${listingName}"? This action cannot be undone.`)) {
      return
    }

    try {
      const response = await fetch(`/api/supplier/listings/${listingId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      if (response.ok) {
        toast.success('Listing deleted successfully!')
        setListings(prev => prev.filter(listing => listing.id !== listingId))
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to delete listing')
      }
    } catch (error) {
      console.error('Error deleting listing:', error)
      toast.error('Failed to delete listing')
    }
  }

  const handleContactSupplier = (supplierId: string) => {
    router.push(`/messages?supplier=${supplierId}`)
  }

  const handlePlaceOrder = (listingId: string) => {
    router.push(`/orders/new?listing=${listingId}`)
  }

  const activeListings = listings.filter(listing => listing.status === 'AVAILABLE')
  const totalViews = 0 // Placeholder - would need tracking system
  const totalInquiries = 0 // Placeholder - would need tracking system

  const formatPrice = (amount: number) => {
    return `₱${(amount / 100).toLocaleString()}` // Convert from centavos
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)
    
    if (diffInHours < 1) return 'Just now'
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`
    return date.toLocaleDateString()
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
                <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                  {/* Header Skeleton */}
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-4 w-96" />
                  </div>
                  
                  {/* Stats Grid Skeleton - Only for supplier view */}
                  {!isBuyerView && (
                    <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <Card key={i}>
                          <CardContent className="p-4">
                            <div className="flex items-center space-x-3">
                              <Skeleton className="h-10 w-10 rounded-lg" />
                              <div className="space-y-2">
                                <Skeleton className="h-4 w-20" />
                                <Skeleton className="h-6 w-12" />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                  
                  {/* Listings Grid Skeleton */}
                  <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Card key={i}>
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="space-y-2">
                              <Skeleton className="h-6 w-32" />
                              <div className="flex space-x-2">
                                <Skeleton className="h-5 w-16" />
                                <Skeleton className="h-5 w-12" />
                              </div>
                            </div>
                            <Skeleton className="h-8 w-20" />
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <Skeleton className="h-48 w-full rounded-lg" />
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <Skeleton className="h-4 w-16" />
                              <Skeleton className="h-4 w-20" />
                            </div>
                            <div className="flex justify-between">
                              <Skeleton className="h-4 w-20" />
                              <Skeleton className="h-4 w-16" />
                            </div>
                            <div className="flex justify-between">
                              <Skeleton className="h-4 w-24" />
                              <Skeleton className="h-4 w-12" />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Skeleton className="h-8 flex-1" />
                            <Skeleton className="h-8 flex-1" />
                            <Skeleton className="h-8 flex-1" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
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
                {isBuyerView ? (
                  // Buyer View Header - Mobile First
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div className="space-y-2">
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{supplier?.businessName || 'Supplier'}</h1>
                        <p className="text-gray-600 flex items-center text-sm sm:text-base">
                          <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span className="truncate">{supplier?.address}, {supplier?.city}, {supplier?.province}</span>
                        </p>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                          <div className="flex items-center">
                            <Star className="h-4 w-4 text-yellow-500 mr-1" />
                            <span className="text-sm font-medium">{supplier?.avgRating?.toFixed(1) || 'N/A'}</span>
                            <span className="text-xs text-gray-500 ml-1">({supplier?.totalReviews || 0} reviews)</span>
                          </div>
                          {supplier?.verified && (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 w-fit">
                              ✓ Verified Supplier
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 sm:flex-none"
                          onClick={() => handleContactSupplier(supplierId!)}
                        >
                          <Phone className="h-4 w-4 mr-2" />
                          Contact
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          className="flex-1 sm:flex-none"
                          onClick={() => handleContactSupplier(supplierId!)}
                        >
                          <MessageSquare className="h-4 w-4 mr-2" />
                          Message
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  // Supplier View Header - Mobile First
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-2">
                      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">My Fish Inventory</h1>
                      <p className="text-gray-600 text-sm sm:text-base">
                        Manage your fish stock and track performance
                      </p>
                    </div>
                    <Button 
                      variant="default" 
                      size="sm"
                      className="w-full sm:w-auto"
                      onClick={() => router.push('/supplier/listings/new')}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add New Listing
                    </Button>
                  </div>
                )}

                {/* Statistics - Only show for supplier view - Mobile First */}
                {!isBuyerView && (
                  <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-blue-100 rounded-lg">
                            <Package className="h-5 w-5 text-blue-600" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-600">Active Stock</p>
                            <p className="text-lg sm:text-xl font-bold text-gray-900">{activeListings.length}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <Eye className="h-5 w-5 text-green-600" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-600">Total Views</p>
                            <p className="text-lg sm:text-xl font-bold text-gray-900">{totalViews}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-yellow-100 rounded-lg">
                            <TrendingUp className="h-5 w-5 text-yellow-600" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-600">Inquiries</p>
                            <p className="text-lg sm:text-xl font-bold text-gray-900">{totalInquiries}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-purple-100 rounded-lg">
                            <Star className="h-5 w-5 text-purple-600" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-600">Avg. Rating</p>
                            <p className="text-lg sm:text-xl font-bold text-gray-900">
                              {supplier?.avgRating && supplier.avgRating > 0 ? supplier.avgRating.toFixed(1) : 'N/A'}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Listings Grid - Mobile First */}
                {listings.length > 0 ? (
                  <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
                    {listings.map((listing) => (
                      <Card key={listing.id} className="hover:shadow-md transition-all duration-200">
                        <CardHeader className="pb-3">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                            <div className="space-y-2">
                              <CardTitle className="text-lg sm:text-xl">{listing.species.name}</CardTitle>
                              <div className="flex flex-wrap items-center gap-2">
                                {getStatusBadge(listing.status)}
                                {getFreshnessBadge(listing.freshnessHours)}
                              </div>
                            </div>
                            <div className="text-left sm:text-right">
                              <p className="text-xl sm:text-2xl font-bold text-green-600">
                                {formatPrice(listing.pricePerKg)}
                              </p>
                              <p className="text-xs sm:text-sm text-gray-500">per kg</p>
                            </div>
                          </div>
                        </CardHeader>
                
                        {/* Photo Display - Mobile First */}
                        {listing.photos && listing.photos.length > 0 ? (
                          <div className="px-4 sm:px-6 pb-4">
                            <div className="relative">
                              <img
                                src={listing.photos[0].url}
                                alt={listing.photos[0].caption || `${listing.species.name} photo`}
                                className="w-full h-40 sm:h-48 object-cover rounded-lg"
                              />
                              {listing.photos.length > 1 && (
                                <div className="absolute top-2 right-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded-full text-xs">
                                  +{listing.photos.length - 1} more
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="px-4 sm:px-6 pb-4">
                            <div className="w-full h-40 sm:h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                              <Fish className="h-12 w-12 text-gray-400" />
                            </div>
                          </div>
                        )}
                        
                        <CardContent className="space-y-4 px-4 sm:px-6">
                          {/* Listing Details - Mobile First */}
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div className="space-y-1">
                              <span className="text-gray-600">Grade</span>
                              <Badge variant="outline" className="text-xs">Grade {listing.grade || 'N/A'}</Badge>
                            </div>
                            
                            <div className="space-y-1">
                              <span className="text-gray-600">Available</span>
                              <span className={`block font-medium ${listing.availableKg === 0 ? 'text-red-600' : 'text-gray-900'}`}>
                                {listing.availableKg} kg
                              </span>
                            </div>
                            
                            <div className="space-y-1">
                              <span className="text-gray-600">Min Order</span>
                              <span className="block text-gray-900">{listing.minOrderKg} kg</span>
                            </div>
                            
                            <div className="space-y-1">
                              <span className="text-gray-600">Created</span>
                              <span className="block text-gray-900">{formatDate(listing.createdAt)}</span>
                            </div>
                          </div>

                          {/* Description */}
                          {listing.notes && (
                            <div>
                              <h4 className="font-medium text-sm text-gray-700 mb-2">Description</h4>
                              <p className="text-sm text-gray-600 line-clamp-2">
                                {listing.notes}
                              </p>
                            </div>
                          )}

                          {/* Action Buttons - Mobile First */}
                          <div className="flex flex-col sm:flex-row gap-2 pt-2">
                            {isBuyerView ? (
                              // Buyer actions
                              <>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="flex-1"
                                  onClick={() => router.push(`/listings/${listing.id}`)}
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  View Details
                                </Button>
                                <Button 
                                  variant="default" 
                                  size="sm" 
                                  className="flex-1"
                                  onClick={() => handlePlaceOrder(listing.id)}
                                >
                                  <ShoppingCart className="h-3 w-3 mr-1" />
                                  Place Order
                                </Button>
                              </>
                            ) : (
                              // Supplier actions
                              <>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="flex-1"
                                  onClick={() => router.push(`/supplier/listings/${listing.id}`)}
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  View
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="flex-1"
                                  onClick={() => router.push(`/supplier/listings/${listing.id}/edit`)}
                                >
                                  <Edit className="h-3 w-3 mr-1" />
                                  Edit
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="flex-1"
                                  onClick={() => handleDelete(listing.id, listing.species.name)}
                                >
                                  <Trash2 className="h-3 w-3 mr-1" />
                                  Delete
                                </Button>
                              </>
                            )}
                          </div>
                        </CardContent>
              </Card>
            ))}
          </div>
                ) : (
                  /* Empty State - Mobile First */
                  <Card>
                    <CardContent className="py-8 sm:py-12 text-center">
                      <div className="text-gray-500">
                        <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p className="text-lg font-medium mb-2">
                          {isBuyerView ? 'No fish inventory available' : 'No fish inventory yet'}
                        </p>
                        <p className="text-sm text-gray-600 max-w-md mx-auto">
                          {isBuyerView 
                            ? supplier 
                              ? `${supplier.businessName} doesn't have any active listings at the moment. Check back later for fresh fish!`
                              : 'This supplier doesn\'t have any active listings at the moment'
                            : 'Create your first fish listing to start attracting buyers'
                          }
                        </p>
                        
                        {isBuyerView && (
                          <div className="mt-6 space-y-4">
                            <div className="text-xs text-gray-400 space-y-1">
                              <p>• This supplier may be temporarily out of stock</p>
                              <p>• Check back later for new arrivals</p>
                              <p>• Browse other suppliers on the map</p>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2 justify-center">
                              <Button 
                                variant="outline" 
                                size="sm"
                                className="w-full sm:w-auto"
                                onClick={() => window.location.href = '/map'}
                              >
                                <MapPin className="h-3 w-3 mr-1" />
                                View Map
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                className="w-full sm:w-auto"
                                onClick={() => window.location.href = '/listings'}
                              >
                                <Package className="h-3 w-3 mr-1" />
                                Browse All Listings
                              </Button>
                            </div>
                          </div>
                        )}
                        
                        {!isBuyerView && (
                          <Button 
                            variant="default" 
                            size="sm"
                            className="mt-4 w-full sm:w-auto"
                            onClick={() => router.push('/supplier/listings/new')}
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Create First Listing
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
