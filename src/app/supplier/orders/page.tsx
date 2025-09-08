import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { Package, Clock, CheckCircle, XCircle, User, MapPin, Phone, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { prisma } from '@/lib/prisma'

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'REQUESTED':
      return <Clock className="h-4 w-4 text-yellow-500" />
    case 'ACCEPTED':
      return <Package className="h-4 w-4 text-blue-500" />
    case 'READY':
      return <CheckCircle className="h-4 w-4 text-green-500" />
    case 'COMPLETED':
      return <CheckCircle className="h-4 w-4 text-green-600" />
    case 'CANCELED':
      return <XCircle className="h-4 w-4 text-red-500" />
    default:
      return <Clock className="h-4 w-4 text-gray-500" />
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
      return <Badge variant="default" className="bg-green-600">Completed</Badge>
    case 'CANCELED':
      return <Badge variant="destructive">Canceled</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

export default async function SupplierOrdersPage() {
  const session = await getServerSession(authOptions)
  
  if (!session?.user) {
    redirect('/auth/signin')
  }

  if (session.user.role !== 'SUPPLIER') {
    redirect('/')
  }

  // Get supplier profile
  const supplier = await prisma.supplier.findUnique({
    where: { userId: session.user.id }
  })

  if (!supplier) {
    redirect('/supplier/setup')
  }

  // Get orders for this supplier
  const orders = await prisma.order.findMany({
    where: {
      listing: {
        supplierId: supplier.id
      }
    },
    include: {
      buyer: {
        include: {
          user: true
        }
      },
      listing: {
        include: {
          species: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  })

  const formatPrice = (amount: number) => {
    return `₱${(amount / 100).toLocaleString()}` // Convert from centavos
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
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
                <div className="space-y-2">
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Incoming Orders</h1>
                  <p className="text-gray-600 text-sm sm:text-base">
                    Manage orders from buyers and track your sales
                  </p>
                </div>

                {/* Orders List - Mobile First */}
                {orders.length > 0 ? (
                  <div className="space-y-4">
                    {orders.map((order: any) => (
                      <Card key={order.id} className="hover:shadow-md transition-shadow">
                        <CardHeader className="pb-3">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                            <div className="space-y-2">
                              <div className="flex items-center space-x-2">
                                {getStatusIcon(order.status)}
                                <CardTitle className="text-lg">{order.listing.species.name}</CardTitle>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {getStatusBadge(order.status)}
                                <Badge variant="outline" className="text-xs">
                                  Order #{order.id.slice(-8)}
                                </Badge>
                              </div>
                            </div>
                            <div className="text-left sm:text-right">
                              <p className="text-xl sm:text-2xl font-bold text-green-600">
                                {formatPrice(order.totalAmount)}
                              </p>
                              <p className="text-xs sm:text-sm text-gray-500">
                                {order.qtyKg}kg • {formatDate(order.createdAt)}
                              </p>
                            </div>
                          </div>
                        </CardHeader>
                        
                        <CardContent className="space-y-4">
                          {/* Order Details - Mobile First */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <h4 className="font-medium text-sm text-gray-700">Buyer Information</h4>
                              <div className="space-y-1">
                                <div className="flex items-center space-x-2">
                                  <User className="h-4 w-4 text-gray-500" />
                                  <span className="text-sm">{order.buyer.user.name}</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <MapPin className="h-4 w-4 text-gray-500" />
                                  <span className="text-sm">{order.buyer.address}</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Phone className="h-4 w-4 text-gray-500" />
                                  <span className="text-sm">{order.buyer.user.phone || 'N/A'}</span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="space-y-2">
                              <h4 className="font-medium text-sm text-gray-700">Order Details</h4>
                              <div className="space-y-1 text-sm">
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Quantity</span>
                                  <span>{order.qtyKg} kg</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Price per kg</span>
                                  <span>{formatPrice(order.listing.pricePerKg)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Total Amount</span>
                                  <span className="font-medium">{formatPrice(order.totalAmount)}</span>
                                </div>
                              </div>
                            </div>
                          </div>


                          {/* Action Buttons - Mobile First */}
                          <div className="flex flex-col sm:flex-row gap-2 pt-2">
                            {order.status === 'REQUESTED' && (
                              <>
                                <Button variant="outline" size="sm" className="flex-1 order-action-btn" data-order-id={order.id} data-action="accept">
                                  Accept Order
                                </Button>
                                <Button variant="default" size="sm" className="flex-1 order-action-btn" data-order-id={order.id} data-action="accept">
                                  Confirm Order
                                </Button>
                              </>
                            )}
                            {order.status === 'ACCEPTED' && (
                              <Button variant="default" size="sm" className="flex-1 order-action-btn" data-order-id={order.id} data-action="ready">
                                Mark as Ready
                              </Button>
                            )}
                            {order.status === 'READY' && (
                              <Button variant="default" size="sm" className="flex-1 order-action-btn" data-order-id={order.id} data-action="complete">
                                Mark as Completed
                              </Button>
                            )}
                            <Button variant="outline" size="sm" className="flex-1" asChild>
                              <a href={`/messages?order=${order.id}`}>
                                <MessageSquare className="h-3 w-3 mr-1" />
                                Contact Buyer
                              </a>
                            </Button>
                            <Button variant="outline" size="sm" className="flex-1" asChild>
                              <a href={`/supplier/listings/${order.listing.id}`}>
                                View Listing
                              </a>
                            </Button>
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
                        <p className="text-lg font-medium mb-2">No orders yet</p>
                        <p className="text-sm text-gray-600 mb-4">Create listings to start receiving orders from buyers</p>
                        <Button variant="default" size="sm" className="w-full sm:w-auto" asChild>
                          <a href="/supplier/listings/new">Create Listing</a>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Order Action Script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              document.addEventListener('DOMContentLoaded', function() {
                const actionButtons = document.querySelectorAll('.order-action-btn');
                
                actionButtons.forEach(button => {
                  button.addEventListener('click', async function() {
                    const orderId = this.dataset.orderId;
                    const action = this.dataset.action;
                    
                    let newStatus = '';
                    switch(action) {
                      case 'accept':
                        newStatus = 'ACCEPTED';
                        break;
                      case 'ready':
                        newStatus = 'READY';
                        break;
                      case 'complete':
                        newStatus = 'COMPLETED';
                        break;
                      case 'cancel':
                        newStatus = 'CANCELED';
                        break;
                    }
                    
                    if (newStatus) {
                      try {
                        const response = await fetch(\`/api/supplier/orders/\${orderId}\`, {
                          method: 'PUT',
                          headers: {
                            'Content-Type': 'application/json',
                          },
                          body: JSON.stringify({ status: newStatus })
                        });
                        
                        if (response.ok) {
                          window.location.reload();
                        } else {
                          alert('Failed to update order status');
                        }
                      } catch (error) {
                        console.error('Error updating order:', error);
                        alert('Failed to update order status');
                      }
                    }
                  });
                });
              });
            `
          }}
        />
      </SidebarInset>
    </SidebarProvider>
  )
}