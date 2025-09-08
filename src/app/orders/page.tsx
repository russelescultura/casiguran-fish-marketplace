'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Package, Clock, CheckCircle, XCircle, MapPin, Phone, Eye, ShoppingCart, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useRouter } from 'next/navigation'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import toast from 'react-hot-toast'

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
  updatedAt: string
  listing: {
    title: string
    price: number
    grade?: string
    species: string
  }
  supplier: {
    businessName: string
    address: string
    city: string
    province: string
  }
  buyer: {
    name: string
    email: string
  }
}

export default function OrdersPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    if (session?.user) {
      fetchOrders()
    }
  }, [session?.user])

  const fetchOrders = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const response = await fetch('/api/orders')
      
      if (response.ok) {
        const data = await response.json()
        setOrders(data.orders || [])
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Failed to fetch orders')
        toast.error('Failed to load orders')
      }
    } catch (error) {
      console.error('Error fetching orders:', error)
      setError('Failed to fetch orders')
      toast.error('Failed to load orders')
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'REQUESTED':
        return <Clock className="h-5 w-5 text-yellow-500" />
      case 'ACCEPTED':
        return <CheckCircle className="h-5 w-5 text-blue-500" />
      case 'READY':
        return <Package className="h-5 w-5 text-green-500" />
      case 'COMPLETED':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'CANCELED':
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <Clock className="h-5 w-5 text-gray-500" />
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

  const handleViewOrder = (order: Order) => {
    setSelectedOrder(order)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedOrder(null)
  }

  const handlePlaceNewOrder = () => {
    router.push('/map')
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
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading orders...</p>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (error) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="text-center py-12">
                <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">{error}</p>
                <Button onClick={fetchOrders} variant="outline">
                  Try Again
                </Button>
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
            <div className="flex flex-col gap-3 py-3 sm:gap-4 sm:py-4 md:gap-6 md:py-6">
              <div className="px-3 sm:px-4 lg:px-6">
                <div className="max-w-7xl mx-auto w-full">
              {/* Header */}
              <div className="mb-4 sm:mb-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">My Orders</h1>
                    <p className="text-sm text-gray-600 mt-1 sm:text-base sm:mt-2">
                      Track your fish orders and delivery status
                    </p>
                  </div>
                  <Button onClick={handlePlaceNewOrder} variant="default" className="w-full sm:w-auto">
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Place New Order</span>
                    <span className="sm:hidden">New Order</span>
                  </Button>
                </div>
              </div>

              {/* Orders List */}
              {orders.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No orders yet</h3>
                    <p className="text-gray-600 mb-4">
                      Start shopping for fresh fish from local suppliers
                    </p>
                    <Button onClick={handlePlaceNewOrder} variant="default">
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      Browse Fish Listings
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4 sm:space-y-6">
                  {orders.map((order) => (
                    <Card key={order.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4 sm:p-6">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                              {getStatusIcon(order.status)}
                              <div>
                                <h3 className="text-base font-medium text-gray-900 sm:text-lg">
                                  {order.listing.title}
                                </h3>
                                <p className="text-xs text-gray-500 sm:text-sm">
                                  Order #{order.id}
                                </p>
                              </div>
                            </div>
                            <div className="sm:hidden mb-3">
                              {getStatusBadge(order.status)}
                            </div>
                          </div>
                          
                          <div className="hidden sm:block">
                            {getStatusBadge(order.status)}
                          </div>
                        </div>
                      
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 mb-4">
                        <div>
                          <p className="text-xs font-medium text-gray-700 sm:text-sm">Quantity</p>
                          <p className="text-base font-semibold text-gray-900 sm:text-lg">
                            {order.qtyKg} kg
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-700 sm:text-sm">Total Amount</p>
                          <p className="text-base font-semibold text-green-600 sm:text-lg">
                            ₱{(order.totalAmount / 100).toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-700 sm:text-sm">Delivery Method</p>
                          <p className="text-xs text-gray-900 sm:text-sm">
                            {order.method}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4">
                        <div>
                          <p className="text-xs font-medium text-gray-700 sm:text-sm">Supplier</p>
                          <p className="text-xs text-gray-900 sm:text-sm">
                            {order.supplier.businessName}
                          </p>
                          <div className="flex items-center text-xs text-gray-500 mt-1 sm:text-sm">
                            <MapPin className="h-3 w-3 mr-1 sm:h-4 sm:w-4" />
                            <span className="hidden sm:inline">{order.supplier.address}, {order.supplier.city}, {order.supplier.province}</span>
                            <span className="sm:hidden">{order.supplier.city}, {order.supplier.province}</span>
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-700 sm:text-sm">Order Date</p>
                          <p className="text-xs text-gray-900 sm:text-sm">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </p>
                          <p className="text-xs text-gray-500 sm:text-sm">
                            {new Date(order.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>

                      {order.deliveryAddress && (
                        <div className="mb-3 sm:mb-4">
                          <p className="text-xs font-medium text-gray-700 sm:text-sm">Delivery Address</p>
                          <p className="text-xs text-gray-900 sm:text-sm">{order.deliveryAddress}</p>
                        </div>
                      )}

                      {order.buyerNotes && (
                        <div className="mb-3 sm:mb-4">
                          <p className="text-xs font-medium text-gray-700 sm:text-sm">Special Instructions</p>
                          <p className="text-xs text-gray-900 sm:text-sm">{order.buyerNotes}</p>
                        </div>
                      )}

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-3 sm:pt-4 border-t border-gray-200">
                        <div className="flex items-center gap-2 text-xs text-gray-500 sm:text-sm">
                          <span>Payment: {order.paymentMethod.replace(/_/g, ' ')}</span>
                          {order.method === 'DELIVERY' && (
                            <span>• Delivery</span>
                          )}
                        </div>
                        <Button
                          onClick={() => handleViewOrder(order)}
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto text-xs sm:text-sm"
                        >
                          <Eye className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                          <span className="hidden sm:inline">View Details</span>
                          <span className="sm:hidden">View</span>
                        </Button>
                      </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>

      {/* Order Details Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Order Details
            </DialogTitle>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="space-y-6">
              {/* Order Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {selectedOrder.listing.title}
                  </h3>
                  <p className="text-sm text-gray-500">
                    Order #{selectedOrder.id}
                  </p>
                </div>
                {getStatusBadge(selectedOrder.status)}
              </div>

              {/* Order Information Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Order Information</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Quantity:</span>
                        <span className="font-medium">{selectedOrder.qtyKg} kg</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Amount:</span>
                        <span className="font-medium text-green-600">
                          ₱{(selectedOrder.totalAmount / 100).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Delivery Method:</span>
                        <span className="font-medium">{selectedOrder.method}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Payment Method:</span>
                        <span className="font-medium">
                          {selectedOrder.paymentMethod.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Supplier Information</h4>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-gray-600">Business Name:</span>
                        <p className="font-medium">{selectedOrder.supplier.businessName}</p>
                      </div>
                      <div className="flex items-center text-gray-600">
                        <MapPin className="h-4 w-4 mr-1" />
                        <span className="text-sm">
                          {selectedOrder.supplier.address}, {selectedOrder.supplier.city}, {selectedOrder.supplier.province}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Order Timeline</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Order Date:</span>
                        <span className="font-medium">
                          {new Date(selectedOrder.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Order Time:</span>
                        <span className="font-medium">
                          {new Date(selectedOrder.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Information */}
              {(selectedOrder.deliveryAddress || selectedOrder.buyerNotes) && (
                <div className="space-y-4">
                  {selectedOrder.deliveryAddress && (
                    <div>
                      <h4 className="font-medium text-gray-700 mb-2">Delivery Address</h4>
                      <p className="text-sm text-gray-900 bg-gray-50 p-3 rounded-lg">
                        {selectedOrder.deliveryAddress}
                      </p>
                    </div>
                  )}

                  {selectedOrder.buyerNotes && (
                    <div>
                      <h4 className="font-medium text-gray-700 mb-2">Special Instructions</h4>
                      <p className="text-sm text-gray-900 bg-gray-50 p-3 rounded-lg">
                        {selectedOrder.buyerNotes}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <Button
                  onClick={handleCloseModal}
                  variant="outline"
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    handleCloseModal()
                    router.push(`/orders/${selectedOrder.id}`)
                  }}
                  variant="default"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View Full Page
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  )
}
