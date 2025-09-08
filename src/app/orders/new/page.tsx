'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Package, MapPin, Phone, Clock, Truck, ShoppingCart, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import toast from 'react-hot-toast'

interface Listing {
  id: string
  title: string
  pricePerKg: number
  unit: string
  quantity: number
  status: string
  freshnessHours: number
  harvestAt: string
  supplier: {
    id: string
    businessName: string
    address: string
    city: string
    province: string
    lat: number
    lng: number
    verified: boolean
    avgRating: number
    totalReviews: number
  }
  species: {
    name: string
    category: string
  }
  createdAt: string
}

export default function NewOrderPage() {
  const { data: session } = useSession()
  const searchParams = useSearchParams()
  const router = useRouter()
  const listingId = searchParams?.get('listing')
  
  const [listing, setListing] = useState<Listing | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [orderData, setOrderData] = useState({
    quantity: '',
    deliveryMethod: 'PICKUP',
    deliveryAddress: '',
    notes: '',
    paymentMethod: 'CASH_ON_DELIVERY'
  })

  useEffect(() => {
    if (!listingId) {
      toast.error('No listing selected')
      router.push('/map')
      return
    }

    if (session?.user) {
      fetchListing()
    }
  }, [listingId, session?.user])

  const fetchListing = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/listings/${listingId}`)
      
      if (response.ok) {
        const data = await response.json()
        setListing(data.listing)
      } else {
        toast.error('Failed to load listing details')
        router.push('/map')
      }
    } catch (error) {
      console.error('Error fetching listing:', error)
      toast.error('Failed to load listing details')
      router.push('/map')
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setOrderData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!listing || !session?.user) {
      toast.error('Please sign in to place orders')
      return
    }

    const quantity = parseFloat(orderData.quantity)
    if (!quantity || quantity <= 0) {
      toast.error('Please enter a valid quantity')
      return
    }

    if (quantity > listing.quantity) {
      toast.error(`Only ${listing.quantity}kg available`)
      return
    }

    try {
      setIsLoading(true)
      
      const orderPayload = {
        listingId: listing.id,
        supplierId: listing.supplier.id,
        quantity: quantity,
        deliveryMethod: orderData.deliveryMethod,
        deliveryAddress: orderData.deliveryMethod === 'DELIVERY' ? orderData.deliveryAddress : undefined,
        notes: orderData.notes || undefined,
        paymentMethod: orderData.paymentMethod
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderPayload)
      })

      if (response.ok) {
        const data = await response.json()
        toast.success('Order placed successfully!')
        router.push(`/orders/${data.order.id}`)
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to place order')
      }
    } catch (error) {
      console.error('Error placing order:', error)
      toast.error('Failed to place order. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (!session?.user) {
    return null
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
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading order form...</p>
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
                <div className="text-center">
                  <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Listing not found</p>
                  <Button onClick={() => router.push('/map')} className="mt-4">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Map
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  const totalAmount = parseFloat(orderData.quantity) * (listing.pricePerKg / 100)

  return (
    <SidebarProvider>
      <FishMartSidebar variant="inset" />
      <SidebarInset>
        <FishMartHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Header */}
        <div className="mb-6">
          <Button
            variant="outline"
            onClick={() => router.push('/map')}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Map
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">Place New Order</h1>
          <p className="text-gray-600 mt-2">
            Order fresh fish from {listing.supplier.businessName}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Order Form */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <ShoppingCart className="h-5 w-5 mr-2" />
                  Order Details
                </CardTitle>
                <CardDescription>
                  Fill in the details for your order
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Quantity */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity (kg)
                    </label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max={listing.quantity}
                      value={orderData.quantity}
                      onChange={(e) => handleInputChange('quantity', e.target.value)}
                      placeholder={`Max: ${listing.quantity}kg`}
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Available: {listing.quantity}kg
                    </p>
                  </div>

                  {/* Delivery Method */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Delivery Method
                    </label>
                    <select
                      value={orderData.deliveryMethod}
                      onChange={(e) => handleInputChange('deliveryMethod', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="PICKUP">Pickup</option>
                      <option value="DELIVERY">Delivery</option>
                    </select>
                  </div>

                  {/* Delivery Address */}
                  {orderData.deliveryMethod === 'DELIVERY' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Delivery Address
                      </label>
                      <Input
                        value={orderData.deliveryAddress}
                        onChange={(e) => handleInputChange('deliveryAddress', e.target.value)}
                        placeholder="Enter your delivery address"
                        required
                      />
                    </div>
                  )}

                  {/* Payment Method */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Payment Method
                    </label>
                    <select
                      value={orderData.paymentMethod}
                      onChange={(e) => handleInputChange('paymentMethod', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="CASH_ON_DELIVERY">Cash on Delivery</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                      <option value="CASH_ON_PICKUP">Cash on Pickup</option>
                    </select>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Special Instructions
                    </label>
                    <textarea
                      value={orderData.notes}
                      onChange={(e) => handleInputChange('notes', e.target.value)}
                      placeholder="Any special requirements or notes..."
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    className="w-full"
                    variant="default"
                    disabled={isLoading}
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    {isLoading ? 'Placing Order...' : `Place Order - ₱${totalAmount.toLocaleString()}`}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Listing Details */}
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">{listing.title}</h4>
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex justify-between">
                      <span>Price per kg:</span>
                      <span className="font-medium">₱{((listing.pricePerKg || 0) / 100).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Quantity:</span>
                      <span className="font-medium">{orderData.quantity || 0}kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Amount:</span>
                      <span className="font-medium text-lg text-green-600">
                        ₱{totalAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Supplier Details */}
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">Supplier Information</h4>
                  <div className="space-y-2 text-sm text-blue-800">
                    <div className="flex items-center">
                      <Package className="h-4 w-4 mr-2" />
                      <span>{listing.supplier.businessName}</span>
                      {listing.supplier.verified && (
                        <Badge variant="secondary" className="ml-2 bg-green-100 text-green-800">
                          Verified
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2" />
                      <span>{listing.supplier.address}, {listing.supplier.city}, {listing.supplier.province}</span>
                    </div>
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 mr-2" />
                      <span>Freshness: ≤{listing.freshnessHours}h</span>
                    </div>
                  </div>
                </div>

                {/* Order Details */}
                <div className="p-4 bg-green-50 rounded-lg">
                  <h4 className="font-medium text-green-900 mb-2">Order Details</h4>
                  <div className="space-y-2 text-sm text-green-800">
                    <div className="flex justify-between">
                      <span>Delivery Method:</span>
                      <span className="font-medium">{orderData.deliveryMethod}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Payment Method:</span>
                      <span className="font-medium">{orderData.paymentMethod.replace(/_/g, ' ')}</span>
                    </div>
                    {orderData.deliveryMethod === 'DELIVERY' && orderData.deliveryAddress && (
                      <div>
                        <span className="block mb-1">Delivery Address:</span>
                        <span className="font-medium">{orderData.deliveryAddress}</span>
                      </div>
                    )}
                  </div>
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



