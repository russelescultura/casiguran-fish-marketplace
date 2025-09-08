'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { MapPin, Phone, Mail, Star, Calendar, Package, Truck, Clock, Shield, Building } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import toast from 'react-hot-toast'

interface Listing {
  id: string
  title: string
  description: string
  pricePerKg: number
  availableKg: number
  category: string
  photos: Array<{
    id: string
    url: string
    caption?: string
    ordering: number
  }>
  status: string
  grade?: string
  minOrderKg: number
  originalKg: number
  harvestAt: string
  freshnessHours: number
  expiresAt: string
  supportsDelivery: boolean
  supportsPickup: boolean
  deliveryFee?: number
  pickupLocation?: string
  contactInfo?: string
  supplier: {
    id: string
    businessName: string
    profileImage?: string | null
    address: string
    city: string
    province: string
    lat: number
    lng: number
    phone: string
    email: string
    verified: boolean
    avgRating: number
    totalReviews: number
  }
  createdAt: string
  updatedAt: string
}

export default function ListingDetailPage() {
  const params = useParams()
  const { data: session } = useSession()
  const [listing, setListing] = useState<Listing | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0)

  const listingId = params?.id as string

  useEffect(() => {
    if (listingId) {
      fetchListing()
    }
  }, [listingId])

  useEffect(() => {
    if (listing && listing.photos && listing.photos.length > 0) {
      setSelectedPhotoIndex(0)
    }
  }, [listing])

  const fetchListing = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/listings/${listingId}`)
      
      if (!response.ok) {
        if (response.status === 404) {
          setError('Listing not found')
        } else {
          setError('Failed to load listing')
        }
        return
      }

      const data = await response.json()
      setListing(data.listing)
    } catch (error) {
      console.error('Error fetching listing:', error)
      setError('Failed to load listing')
    } finally {
      setIsLoading(false)
    }
  }

  const formatPrice = (amountInCentavos: number) => {
    return `₱${Number((amountInCentavos || 0) / 100).toLocaleString('en-PH', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    })}`
  }
  
  const isSupplier = session?.user?.role === 'SUPPLIER'

  const handleContactSupplier = () => {
    if (!session?.user) {
      toast.error('Please sign in to contact suppliers')
      return
    }
    
    // Navigate to messages or open contact form
    window.location.href = `/messages?supplier=${listing?.supplier.id}&listing=${listingId}`
  }

  const handlePlaceOrder = () => {
    if (!session?.user) {
      toast.error('Please sign in to place orders')
      return
    }
    
    // Navigate to order creation
    window.location.href = `/orders/new?listing=${listingId}`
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
                <div className="flex items-center justify-center h-64">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading listing...</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (error || !listing) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                <div className="text-center">
                  <h1 className="text-2xl font-bold text-gray-900 mb-4">Listing Not Found</h1>
                  <p className="text-gray-600 mb-6">{error || 'The listing you are looking for does not exist.'}</p>
                  <Button onClick={() => window.history.back()}>
                    Go Back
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
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Breadcrumb */}
        <nav className="flex mb-6" aria-label="Breadcrumb">
          <ol className="inline-flex items-center space-x-1 md:space-x-3">
            <li className="inline-flex items-center">
              <a href="/" className="text-gray-700 hover:text-blue-600">Home</a>
            </li>
            <li>
              <div className="flex items-center">
                <span className="mx-2 text-gray-400">/</span>
                <a href="/supplier/listings" className="text-gray-700 hover:text-blue-600">Listings</a>
              </div>
            </li>
            <li aria-current="page">
              <div className="flex items-center">
                <span className="mx-2 text-gray-400">/</span>
                <span className="text-gray-500">{listing.title}</span>
              </div>
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
                         {/* Listing Photos */}
             <Card>
               <CardContent className="p-0">
                 {listing.photos && listing.photos.length > 0 ? (
                   <div className="relative">
                     {/* Main Photo */}
                     <img 
                       src={listing.photos[selectedPhotoIndex].url} 
                       alt={listing.photos[selectedPhotoIndex].caption || listing.title}
                       className="w-full h-64 object-cover rounded-t-lg"
                     />
                     
                     {/* Photo Counter */}
                     {listing.photos.length > 1 && (
                       <div className="absolute top-4 right-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm">
                         {selectedPhotoIndex + 1} of {listing.photos.length}
                       </div>
                     )}
                   </div>
                 ) : (
                   <div className="w-full h-64 bg-gray-200 rounded-t-lg flex items-center justify-center">
                     <Package className="h-16 w-16 text-gray-400" />
                     <p className="text-gray-500 mt-2">No photos available</p>
                   </div>
                 )}
               </CardContent>
             </Card>

                         {/* Photo Gallery (if multiple photos) */}
             {listing.photos && listing.photos.length > 1 && (
               <Card>
                 <CardHeader>
                   <CardTitle className="text-lg">Photo Gallery</CardTitle>
                 </CardHeader>
                 <CardContent>
                   <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                     {listing.photos.map((photo, index) => (
                       <div key={photo.id} className="relative group">
                         <img
                           src={photo.url}
                           alt={photo.caption || `Photo ${index + 1}`}
                           className={`w-full h-20 object-cover rounded-lg cursor-pointer transition-all ${
                             selectedPhotoIndex === index 
                               ? 'ring-2 ring-blue-500 ring-offset-2' 
                               : 'hover:opacity-80'
                           }`}
                           onClick={() => {
                             setSelectedPhotoIndex(index)
                           }}
                         />
                         {photo.caption && (
                           <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-2 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">
                             {photo.caption}
                           </div>
                         )}
                         {/* Selected indicator */}
                         {selectedPhotoIndex === index && (
                           <div className="absolute top-1 right-1 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                             ✓
                           </div>
                         )}
                       </div>
                     ))}
                   </div>
                 </CardContent>
               </Card>
             )}

            {/* Listing Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">{listing.title}</CardTitle>
                <CardDescription className="text-lg">
                  {listing.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Category</label>
                    <p className="text-gray-900">{listing.category}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Status</label>
                    <Badge 
                      variant={listing.status === 'AVAILABLE' ? 'default' : 'secondary'}
                      className={listing.status === 'SOLD_OUT' ? 'bg-red-100 text-red-800' : 
                               listing.status === 'EXPIRED' ? 'bg-orange-100 text-orange-800' :
                               listing.status === 'LOW_STOCK' ? 'bg-yellow-100 text-yellow-800' : ''}
                    >
                      {listing.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Grade</label>
                    <p className="text-gray-900">{listing.grade || 'Standard'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Quantity Available</label>
                    <p className="text-gray-900">{listing.availableKg} kg</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Minimum Order</label>
                    <p className="text-gray-900">{listing.minOrderKg} kg</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Listed On</label>
                    <p className="text-gray-900">
                      {new Date(listing.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Freshness Information */}
                <div className="pt-4 border-t">
                  <h5 className="font-medium text-gray-900 mb-3">Freshness & Delivery</h5>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-500">Harvest Date</label>
                      <p className="text-gray-900">
                        {new Date(listing.harvestAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Expires</label>
                      <p className="text-gray-900">
                        {new Date(listing.expiresAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Freshness</label>
                      <p className="text-gray-900">{listing.freshnessHours} hours</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Delivery Options</label>
                      <div className="flex gap-2 mt-1">
                        {listing.supportsPickup && (
                          <Badge variant="outline" className="text-xs">Pickup</Badge>
                        )}
                        {listing.supportsDelivery && (
                          <Badge variant="outline" className="text-xs">
                            Delivery
                            {listing.deliveryFee ? ` (${formatPrice(listing.deliveryFee)})` : ''}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {listing.pickupLocation && (
                    <div className="mt-3">
                      <label className="text-sm font-medium text-gray-500">Pickup Location</label>
                      <p className="text-gray-900">{listing.pickupLocation}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Price and Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-3xl text-green-600">
                  {formatPrice(listing?.pricePerKg ?? 0)}
                  <span className="text-sm text-gray-500 font-normal">/kg</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!isSupplier ? (
                  <>
                <Button 
                  onClick={handlePlaceOrder}
                  className="w-full"
                  size="lg"
                  disabled={listing.status !== 'AVAILABLE'}
                >
                  <Truck className="h-4 w-4 mr-2" />
                  Place Order
                </Button>
                
                <Button 
                  variant="outline" 
                  onClick={handleContactSupplier}
                  className="w-full"
                  size="lg"
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Contact Supplier
                </Button>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full"
                    size="lg"
                    onClick={() => (window.location.href = `/supplier/listings/${listingId}/edit`)}
                  >
                    Edit Listing
                  </Button>
                )}

                {listing.status !== 'AVAILABLE' && (
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-2">
                      This listing is currently {listing.status.toLowerCase().replace('_', ' ')}
                    </p>
                    {listing.status === 'EXPIRED' && (
                      <p className="text-xs text-orange-600">
                        Harvested on {new Date(listing.harvestAt).toLocaleDateString()}
                      </p>
                    )}
                    {listing.status === 'LOW_STOCK' && (
                      <p className="text-xs text-yellow-600">
                        Only {listing.availableKg} kg remaining
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

                         {/* Supplier Information */}
             <Card>
               <CardHeader>
                 <CardTitle className="flex items-center">
                   <Building className="h-5 w-5 mr-2" />
                   Supplier Details
                 </CardTitle>
               </CardHeader>
               <CardContent className="space-y-4">
                 {/* Supplier Profile Image and Basic Info */}
                 <div className="flex items-center space-x-4">
                   <div className="flex-shrink-0">
                     {listing.supplier.profileImage ? (
                       <img
                         src={listing.supplier.profileImage}
                         alt={`${listing.supplier.businessName} profile`}
                         className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
                       />
                     ) : (
                       <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center border-2 border-gray-200">
                         <Building className="h-8 w-8 text-gray-400" />
                       </div>
                     )}
                   </div>
                   <div className="flex-1">
                     <h4 className="font-medium text-lg">{listing.supplier.businessName}</h4>
                     <div className="flex items-center mt-1">
                       {listing.supplier.verified && (
                         <Shield className="h-4 w-4 text-green-600 mr-1" />
                       )}
                       <span className="text-sm text-gray-600">
                         {listing.supplier.verified ? 'Verified' : 'Unverified'}
                       </span>
                     </div>
                     <div className="flex items-center mt-2">
                       <Star className="h-4 w-4 text-yellow-500 mr-1" />
                       <span className="font-medium">{listing.supplier.avgRating.toFixed(1)}</span>
                       <span className="text-xs text-gray-500 ml-1">
                         ({listing.supplier.totalReviews} reviews)
                       </span>
                     </div>
                   </div>
                 </div>

                <div className="space-y-2">
                  <div className="flex items-center text-sm">
                    <MapPin className="h-4 w-4 text-gray-500 mr-2" />
                    <span>{listing.supplier.address}, {listing.supplier.city}, {listing.supplier.province}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Phone className="h-4 w-4 text-gray-500 mr-2" />
                    <span>{listing.supplier.phone}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Mail className="h-4 w-4 text-gray-500 mr-2" />
                    <span>{listing.supplier.email}</span>
                  </div>
                </div>

                {!isSupplier && (
                <div className="pt-4 border-t">
                  <Button 
                    variant="outline" 
                    onClick={handleContactSupplier}
                    className="w-full"
                    size="sm"
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    Send Message
                  </Button>
                </div>
                )}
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
