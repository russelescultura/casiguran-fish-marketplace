'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useParams, useRouter } from 'next/navigation'
import { Package, CheckCircle, Clock, MapPin, Phone, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

interface Order {
  id: string
  status: string
  qtyKg: number
  totalAmount: number
  method: string
  deliveryAddress?: string
  buyerNotes?: string
  paymentMethod: string
  createdAt: string
  listing: {
    title: string
    price: number
  }
  supplier: {
    businessName: string
  }
}

export default function OrderDetailPage() {
  const { data: session } = useSession()
  const params = useParams()
  const router = useRouter()
  const orderId = params?.id as string
  
  const [order, setOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (session?.user && orderId) {
      fetchOrder()
    }
  }, [session?.user, orderId])

  const fetchOrder = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/orders/${orderId}`)
      
      if (response.ok) {
        const data = await response.json()
        setOrder(data.order)
      } else {
        console.error('Failed to fetch order')
      }
    } catch (error) {
      console.error('Error fetching order:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'REQUESTED':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Requested</Badge>
      case 'ACCEPTED':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-800">Accepted</Badge>
      case 'READY':
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Ready</Badge>
      case 'COMPLETED':
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Completed</Badge>
      case 'CANCELED':
        return <Badge variant="secondary" className="bg-red-100 text-red-800">Canceled</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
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
                  <p className="text-gray-600">Loading order details...</p>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (!order) {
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
                  <p className="text-gray-600">Order not found</p>
                  <Button onClick={() => router.push('/orders')} className="mt-4">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Orders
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
              <div className="px-4 lg:px-6">
                <div className="max-w-7xl mx-auto w-full">
        {/* Header */}
        <div className="mb-6">
          <Button
            variant="outline"
            onClick={() => router.push('/orders')}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Orders
          </Button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Order #{order.id}</h1>
              <p className="text-gray-600 mt-2">
                Order placed on {new Date(order.createdAt).toLocaleDateString()}
              </p>
            </div>
            {getStatusBadge(order.status)}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Order Details */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Package className="h-5 w-5 mr-2" />
                  Order Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Order ID:</span>
                    <span className="font-medium">{order.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    {getStatusBadge(order.status)}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Quantity:</span>
                    <span className="font-medium">{order.qtyKg}kg</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Amount:</span>
                    <span className="font-medium text-lg text-green-600">
                      ₱{(order.totalAmount / 100).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Delivery Method:</span>
                    <span className="font-medium">{order.method}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Method:</span>
                    <span className="font-medium">{order.paymentMethod.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Order Date:</span>
                    <span className="font-medium">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Product & Supplier Details */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Product & Supplier</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Product Details */}
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Product</h4>
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex justify-between">
                      <span>Product:</span>
                      <span className="font-medium">{order.listing.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Price per kg:</span>
                      <span className="font-medium">₱{order.listing.price.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Supplier Details */}
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">Supplier</h4>
                  <div className="space-y-2 text-sm text-blue-800">
                    <div className="flex items-center">
                      <Package className="h-4 w-4 mr-2" />
                      <span>{order.supplier.businessName}</span>
                    </div>
                  </div>
                </div>

                {/* Delivery Details */}
                {order.method === 'DELIVERY' && order.deliveryAddress && (
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h4 className="font-medium text-green-900 mb-2">Delivery Address</h4>
                    <div className="flex items-center text-sm text-green-800">
                      <MapPin className="h-4 w-4 mr-2" />
                      <span>{order.deliveryAddress}</span>
                    </div>
                  </div>
                )}

                {/* Notes */}
                {order.buyerNotes && (
                  <div className="p-4 bg-yellow-50 rounded-lg">
                    <h4 className="font-medium text-yellow-900 mb-2">Special Instructions</h4>
                    <p className="text-sm text-yellow-800">{order.buyerNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex gap-4">
          <Button
            variant="outline"
            onClick={() => router.push('/orders')}
          >
            View All Orders
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push('/map')}
          >
            Continue Shopping
          </Button>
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



