'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { 
  Plus, 
  Package, 
  MessageSquare, 
  Star, 
  TrendingUp, 
  DollarSign, 
  Users, 
  ShoppingCart,
  Eye,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Fish
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { FishMartCards } from '@/components/fishmart-cards'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

interface DashboardData {
  activeListings: number
  totalSales: number
  newMessages: number
  avgRating: number
  recentOrders: any[]
  recentListings: any[]
}

export default function SupplierDashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const formatPrice = (amount: number) => {
    if (!amount || isNaN(amount)) return '₱0'
    return `₱${(amount / 100).toLocaleString()}` // Convert from centavos
  }

  const formatDate = (date: string) => {
    const now = new Date()
    const targetDate = new Date(date)
    const diffInHours = (now.getTime() - targetDate.getTime()) / (1000 * 60 * 60)
    
    if (diffInHours < 1) return 'Just now'
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`
    return targetDate.toLocaleDateString()
  }

  useEffect(() => {
    if (status === 'loading') return
    
    if (!session?.user) {
      router.push('/auth/signin')
      return
    }

    if (session.user.role !== 'SUPPLIER') {
      router.push('/')
      return
    }

    // Fetch dashboard data
    const fetchDashboardData = async () => {
      try {
        console.log('Fetching dashboard data for user:', session.user)
        const response = await fetch('/api/supplier/dashboard')
        console.log('Dashboard response status:', response.status)
        
        if (response.ok) {
          const data = await response.json()
          console.log('Dashboard data received:', data)
          setDashboardData(data)
        } else {
          const errorText = await response.text()
          console.error('Failed to fetch dashboard data:', response.status, errorText)
          // Set default data if API fails
          setDashboardData({
            activeListings: 0,
            totalSales: 0,
            newMessages: 0,
            avgRating: 0,
            recentOrders: [],
            recentListings: []
          })
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
        // Set default data if fetch fails
        setDashboardData({
          activeListings: 0,
          totalSales: 0,
          newMessages: 0,
          avgRating: 0,
          recentOrders: [],
          recentListings: []
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardData()
  }, [session, status, router])

  if (status === 'loading' || isLoading) {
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
                  <Skeleton className="h-8 w-48" />
                  <Skeleton className="h-4 w-96" />
                </div>
                
                {/* Stats Grid Skeleton */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Card key={i}>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-4" />
                      </CardHeader>
                      <CardContent>
                        <Skeleton className="h-8 w-16 mb-1" />
                        <Skeleton className="h-3 w-20" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
                
                {/* Content Skeleton */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                  <Card className="col-span-4">
                    <CardHeader>
                      <Skeleton className="h-6 w-32" />
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <div key={i} className="flex items-center space-x-4">
                            <Skeleton className="h-12 w-12 rounded-full" />
                            <div className="space-y-2">
                              <Skeleton className="h-4 w-32" />
                              <Skeleton className="h-3 w-24" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="col-span-3">
                    <CardHeader>
                      <Skeleton className="h-6 w-32" />
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <div key={i} className="flex items-center space-x-4">
                            <Skeleton className="h-12 w-12 rounded-full" />
                            <div className="space-y-2">
                              <Skeleton className="h-4 w-32" />
                              <Skeleton className="h-3 w-24" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (!dashboardData) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="px-4 lg:px-6">
                <div className="text-center py-8">
                  <p className="text-gray-600">Failed to load dashboard data</p>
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
                {/* Header */}
                <div className="flex flex-col space-y-2">
                  <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
                  <p className="text-muted-foreground">
                    Welcome back! Here's what's happening with your fish business today.
                  </p>
                </div>

                {/* Stats Grid - Mobile First with proper spacing */}
                <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
                <Card className="hover:shadow-md transition-shadow">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs sm:text-sm font-medium">Total Revenue</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="text-xl sm:text-2xl font-bold">{formatPrice(dashboardData.totalSales)}</div>
                    <p className="text-xs text-muted-foreground">
                      +20.1% from last month
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="hover:shadow-md transition-shadow">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs sm:text-sm font-medium">Active Listings</CardTitle>
                    <Package className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="text-xl sm:text-2xl font-bold">{dashboardData.activeListings}</div>
                    <p className="text-xs text-muted-foreground">
                      +2 from last week
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="hover:shadow-md transition-shadow">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs sm:text-sm font-medium">New Messages</CardTitle>
                    <MessageSquare className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="text-xl sm:text-2xl font-bold">{dashboardData.newMessages}</div>
                    <p className="text-xs text-muted-foreground">
                      +12% from last month
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="hover:shadow-md transition-shadow">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs sm:text-sm font-medium">Average Rating</CardTitle>
                    <Star className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="text-xl sm:text-2xl font-bold">{dashboardData.avgRating.toFixed(1)}</div>
                    <p className="text-xs text-muted-foreground">
                      +0.2 from last month
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Quick Actions - Mobile First Design */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                  <CardDescription className="text-sm">
                    Manage your fish listings and business efficiently
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                    <Button variant="default" className="h-auto p-4 flex flex-col items-start space-y-2 min-h-[80px] hover:shadow-md transition-all" asChild>
                        <a href="/supplier/listings/new">
                        <Plus className="h-5 w-5" />
                        <div className="text-left">
                          <div className="font-medium text-sm">Post New Listing</div>
                          <div className="text-xs text-muted-foreground">Add fresh fish to market</div>
                        </div>
                        </a>
                      </Button>
                    <Button variant="outline" className="h-auto p-4 flex flex-col items-start space-y-2 min-h-[80px] hover:shadow-md transition-all" asChild>
                        <a href="/supplier/listings">
                        <Package className="h-5 w-5" />
                        <div className="text-left">
                          <div className="font-medium text-sm">Manage Inventory</div>
                          <div className="text-xs text-muted-foreground">Update stock levels</div>
                        </div>
                        </a>
                      </Button>
                    <Button variant="outline" className="h-auto p-4 flex flex-col items-start space-y-2 min-h-[80px] hover:shadow-md transition-all" asChild>
                        <a href="/supplier/messages">
                        <MessageSquare className="h-5 w-5" />
                        <div className="text-left">
                          <div className="font-medium text-sm">View Messages</div>
                          <div className="text-xs text-muted-foreground">Connect with buyers</div>
                        </div>
                        </a>
                      </Button>
                    <Button variant="outline" className="h-auto p-4 flex flex-col items-start space-y-2 min-h-[80px] hover:shadow-md transition-all" asChild>
                      <a href="/supplier/orders">
                        <ShoppingCart className="h-5 w-5" />
                        <div className="text-left">
                          <div className="font-medium text-sm">View Orders</div>
                          <div className="text-xs text-muted-foreground">Track sales</div>
                        </div>
                      </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>

              {/* Main Content Grid - Mobile First Responsive */}
              <div className="grid gap-4 grid-cols-1 lg:grid-cols-7">
                {/* Recent Orders - Mobile First with proper responsive behavior */}
                <Card className="lg:col-span-4">
                  <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between space-y-2 sm:space-y-0 pb-3">
                    <div>
                      <CardTitle className="text-lg">Recent Orders</CardTitle>
                      <CardDescription className="text-sm">Latest orders from buyers</CardDescription>
              </div>
                    <Button variant="outline" size="sm" className="w-full sm:w-auto" asChild>
                      <a href="/supplier/orders">View All</a>
                    </Button>
            </CardHeader>
            <CardContent>
              {dashboardData.recentOrders.length > 0 ? (
                <div className="space-y-4">
                        {dashboardData.recentOrders.slice(0, 5).map((order: any) => (
                          <div key={order.id} className="flex items-center space-x-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <Fish className="h-5 w-5 text-primary" />
                            </div>
                            <div className="flex-1 space-y-1 min-w-0">
                              <p className="text-sm font-medium leading-none truncate">
                          {order.listing.species.name} - {order.qtyKg}kg
                        </p>
                              <p className="text-xs text-muted-foreground truncate">
                          {order.buyer.user.name} • {formatDate(order.createdAt)}
                        </p>
                      </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-sm font-medium">{formatPrice(order.totalAmount)}</p>
                              <Badge variant="secondary" className="text-xs">
                                {order.status}
                              </Badge>
                            </div>
                    </div>
                  ))}
                </div>
              ) : (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <ShoppingCart className="h-12 w-12 text-muted-foreground/50 mb-4" />
                        <h3 className="text-lg font-medium">No orders yet</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          Start by creating your first fish listing
                        </p>
                        <Button size="sm" asChild>
                          <a href="/supplier/listings/new">Create Listing</a>
                        </Button>
                </div>
              )}
            </CardContent>
          </Card>

                {/* Recent Listings - Mobile First with proper responsive behavior */}
                <Card className="lg:col-span-3">
                  <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between space-y-2 sm:space-y-0 pb-3">
                    <div>
                      <CardTitle className="text-lg">Your Inventory</CardTitle>
                      <CardDescription className="text-sm">Manage your fish stock</CardDescription>
                    </div>
                    <Button variant="outline" size="sm" className="w-full sm:w-auto" asChild>
                      <a href="/supplier/listings">Manage</a>
                    </Button>
             </CardHeader>
            <CardContent>
              {dashboardData.recentListings.length > 0 ? (
                <div className="space-y-4">
                        {dashboardData.recentListings.slice(0, 4).map((listing: any) => (
                          <div key={listing.id} className="flex items-center space-x-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                              <Fish className="h-5 w-5 text-green-600" />
                            </div>
                            <div className="flex-1 space-y-1 min-w-0">
                              <p className="text-sm font-medium leading-none truncate">{listing.species.name}</p>
                              <p className="text-xs text-muted-foreground truncate">
                                Grade {listing.grade} • {listing.availableKg}kg
                        </p>
                      </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-sm font-medium">{formatPrice(listing.pricePerKg)}/kg</p>
                              <p className="text-xs text-muted-foreground">
                                ≤{listing.freshnessHours}h fresh
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <Package className="h-12 w-12 text-muted-foreground/50 mb-4" />
                        <h3 className="text-lg font-medium">No listings yet</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          Start selling your fish today
                        </p>
                        <Button size="sm" asChild>
                    <a href="/supplier/listings/new">Create First Listing</a>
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
      </SidebarInset>
    </SidebarProvider>
  )
}
