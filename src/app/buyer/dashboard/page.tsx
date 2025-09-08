'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Search, Filter, MapPin, Package, Star, Clock, Truck, ShoppingCart, Heart, Eye, Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { FishMartCards } from '@/components/fishmart-cards'
import { DataTable } from '@/components/data-table'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import toast from 'react-hot-toast'
import { useNotifications } from '@/components/providers/notification-provider'

interface Listing {
  id: string
  title: string
  price: number
  unit: string
  quantity: number
  status: string
  freshnessHours: number
  harvestAt: string
  distance?: number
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

interface BuyerStats {
  totalOrders: number
  totalSpent: number
  favoriteSuppliers: number
  lastOrderDate?: string
}

export default function BuyerDashboardPage() {
  const { data: session } = useSession()
  const [listings, setListings] = useState<Listing[]>([])
  const [buyerStats, setBuyerStats] = useState<BuyerStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const { notifications, unreadCount, addNotification } = useNotifications()

  useEffect(() => {
    if (session?.user) {
      fetchDashboardData()
    }
  }, [session?.user])

  // Poll for new available listings and notify buyer
  useEffect(() => {
    if (!session?.user) return

    const NOTIFIED_KEY = 'buyer_seen_listing_ids'
    const readNotifiedIds = (): Set<string> => {
      try {
        const raw = localStorage.getItem(NOTIFIED_KEY)
        return new Set(raw ? JSON.parse(raw) : [])
      } catch {
        return new Set()
      }
    }

    const writeNotifiedIds = (ids: Set<string>) => {
      localStorage.setItem(NOTIFIED_KEY, JSON.stringify(Array.from(ids)))
    }

    const checkNewListings = async () => {
      try {
        const res = await fetch('/api/listings/buyer?status=AVAILABLE')
        if (!res.ok) return
        const data = await res.json()
        const available: Array<Listing> = data.listings || []
        const notified = readNotifiedIds()

        // Notify for listings not seen before
        let changed = false
        available.slice(0, 20).forEach((l) => {
          if (!notified.has(l.id)) {
            addNotification({
              type: 'system',
              title: `New ${l.species.name} available`,
              message: `${l.supplier.businessName} • ₱${l.price.toLocaleString()} per ${l.unit}`,
              actionUrl: `/supplier/listings/${l.id}`
            })
            notified.add(l.id)
            changed = true
          }
        })

        if (changed) writeNotifiedIds(notified)
      } catch (e) {
        // silent fail
      }
    }

    // initial check and interval polling
    checkNewListings()
    const interval = setInterval(checkNewListings, 60000)
    return () => clearInterval(interval)
  }, [session?.user, addNotification])

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true)
      
      // Fetch listings and buyer stats
      const [listingsRes, statsRes] = await Promise.all([
        fetch('/api/listings/buyer'),
        fetch('/api/buyer/stats')
      ])

      if (listingsRes.ok) {
        const data = await listingsRes.json()
        setListings(data.listings)
      }

      if (statsRes.ok) {
        const data = await statsRes.json()
        setBuyerStats(data.stats)
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setIsLoading(false)
    }
  }

  const filteredListings = listings.filter(listing => {
    const matchesSearch = listing.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         listing.supplier.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         listing.species.name.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesPrice = !maxPrice || listing.price <= parseFloat(maxPrice)
    
    const matchesCategory = !selectedCategory || listing.species.category === selectedCategory
    
    return matchesSearch && matchesPrice && matchesCategory
  })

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

  const handleViewListing = (listingId: string) => {
    window.location.href = `/supplier/listings/${listingId}`
  }

  const handleContactSupplier = (supplierId: string, listingId: string) => {
    if (!session?.user) {
      toast.error('Please sign in to contact suppliers')
      return
    }
    window.location.href = `/messages?supplier=${supplierId}&listing=${listingId}`
  }

  const handlePlaceOrder = (listingId: string) => {
    if (!session?.user) {
      toast.error('Please sign in to place orders')
      return
    }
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
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading dashboard...</p>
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
            <div className="flex flex-col gap-3 py-3 sm:gap-4 sm:py-4 md:gap-6 md:py-6">
              {/* KPI Cards */}
              <FishMartCards 
                userRole="BUYER" 
                stats={{
                  totalOrders: buyerStats?.totalOrders,
                  totalSpent: buyerStats?.totalSpent,
                  favoriteSuppliers: buyerStats?.favoriteSuppliers,
                  totalListings: listings.filter(l => l.status === 'AVAILABLE').length,
                }}
              />

              {/* Search and Filters */}
              <div className="mb-4 px-3 sm:mb-6 sm:px-4 lg:px-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-base sm:text-lg">
                      <Search className="h-4 w-4 mr-2 sm:h-5 sm:w-5" />
                      Find Fresh Fish
                    </CardTitle>
                    <CardDescription className="text-xs sm:text-sm">
                      Search for fish suppliers near you and filter by species, price, and freshness
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                      <div className="sm:col-span-2 lg:col-span-2">
                        <Input
                          placeholder="Search by species, supplier, or location..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full text-sm"
                        />
                      </div>
                      <div>
                        <Input
                          placeholder="Max price per kg"
                          type="number"
                          value={maxPrice}
                          onChange={(e) => setMaxPrice(e.target.value)}
                          className="w-full text-sm"
                        />
                      </div>
                      <div>
                        <select
                          value={selectedCategory}
                          onChange={(e) => setSelectedCategory(e.target.value)}
                          className="w-full px-2 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">All Categories</option>
                          <option value="Freshwater">Freshwater</option>
                          <option value="Saltwater">Saltwater</option>
                          <option value="Shellfish">Shellfish</option>
                          <option value="Crustaceans">Crustaceans</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2 lg:col-span-1">
                        <Button 
                          className="w-full text-xs sm:text-sm" 
                          variant="default"
                          onClick={() => {
                            setSearchTerm('')
                            setMaxPrice('')
                            setSelectedCategory('')
                          }}
                        >
                          <Filter className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                          Clear Filters
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Market Overview */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8 px-3 sm:px-4 lg:px-6">
                <Card>
                  <CardContent className="p-3 sm:p-4 lg:p-6">
                    <div className="flex items-center">
                      <div className="p-1.5 sm:p-2 bg-blue-100 rounded-lg">
                        <Package className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-blue-600" />
                      </div>
                      <div className="ml-2 sm:ml-3 lg:ml-4">
                        <p className="text-xs sm:text-sm font-medium text-gray-600">Active Suppliers</p>
                        <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">
                          {listings.filter(l => l.status === 'AVAILABLE').length}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 sm:p-4 lg:p-6">
                    <div className="flex items-center">
                      <div className="p-1.5 sm:p-2 bg-green-100 rounded-lg">
                        <Package className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-green-600" />
                      </div>
                      <div className="ml-2 sm:ml-3 lg:ml-4">
                        <p className="text-xs sm:text-sm font-medium text-gray-600">Available Listings</p>
                        <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">
                          {listings.filter(l => l.status === 'AVAILABLE').length}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 sm:p-4 lg:p-6">
                    <div className="flex items-center">
                      <div className="p-1.5 sm:p-2 bg-purple-100 rounded-lg">
                        <Package className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-purple-600" />
                      </div>
                      <div className="ml-2 sm:ml-3 lg:ml-4">
                        <p className="text-xs sm:text-sm font-medium text-gray-600">Fish Species</p>
                        <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">
                          {new Set(listings.map(l => l.species.name)).size}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3 sm:p-4 lg:p-6">
                    <div className="flex items-center">
                      <div className="p-1.5 sm:p-2 bg-orange-100 rounded-lg">
                        <MapPin className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-orange-600" />
                      </div>
                      <div className="ml-2 sm:ml-3 lg:ml-4">
                        <p className="text-xs sm:text-sm font-medium text-gray-600">Categories</p>
                        <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">
                          {new Set(listings.map(l => l.species.category)).size}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Listings Grid */}
              <div className="mb-4 px-3 sm:mb-6 sm:px-4 lg:px-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center text-base sm:text-lg">
                          <Package className="h-4 w-4 mr-2 sm:h-5 sm:w-5" />
                          Available Listings ({filteredListings.length})
                        </CardTitle>
                        <CardDescription className="text-xs sm:text-sm">
                          Fresh fish from local suppliers in your area
                        </CardDescription>
                      </div>
                      <Button variant="outline" onClick={() => window.location.href = '/map'} className="text-xs sm:text-sm">
                        <MapPin className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden xs:inline">View on Map</span>
                        <span className="xs:hidden">Map</span>
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {filteredListings.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {filteredListings.map((listing) => (
                      <Card key={listing.id} className="hover:shadow-lg transition-shadow">
                        <CardHeader className="p-3 sm:p-6">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                            <div className="flex-1">
                              <CardTitle className="text-base sm:text-lg">{listing.title}</CardTitle>
                              <CardDescription className="flex flex-wrap items-center gap-1 sm:gap-2 mt-1">
                                {getStatusBadge(listing.status)}
                                {getFreshnessBadge(listing.freshnessHours)}
                              </CardDescription>
                            </div>
                            <div className="text-left sm:text-right">
                              <p className="text-xl sm:text-2xl font-bold text-green-600">
                                ₱{listing.price.toLocaleString()}
                              </p>
                              <p className="text-xs sm:text-sm text-gray-500">per {listing.unit}</p>
                            </div>
                          </div>
                        </CardHeader>
                        
                        <CardContent className="p-3 sm:p-6 space-y-3 sm:space-y-4">
                          {/* Listing Details */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs sm:text-sm text-gray-600">Available</span>
                              <span className={`text-xs sm:text-sm font-medium ${listing.quantity === 0 ? 'text-red-600' : 'text-gray-900'}`}>
                                {listing.quantity} {listing.unit}
                              </span>
                            </div>
                            
                            <div className="flex items-center justify-between">
                              <span className="text-xs sm:text-sm text-gray-600">Harvested</span>
                              <span className="text-xs sm:text-sm text-gray-600">
                                {new Date(listing.harvestAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>

                          {/* Supplier Info */}
                          <div className="pt-2 sm:pt-3 border-t">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-medium text-xs sm:text-sm">{listing.supplier.businessName}</h4>
                              <div className="flex items-center">
                                <Star className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-500 mr-1" />
                                <span className="text-xs sm:text-sm font-medium">{listing.supplier.avgRating.toFixed(1)}</span>
                              </div>
                            </div>
                            <div className="flex items-center text-xs sm:text-sm text-gray-600 mb-2 sm:mb-3">
                              <MapPin className="h-3 w-3 mr-1" />
                              <span>{listing.supplier.city}, {listing.supplier.province}</span>
                            </div>
                            {listing.supplier.verified && (
                              <Badge variant="outline" className="text-xs">
                                ✓ Verified Supplier
                              </Badge>
                            )}
                          </div>

                          {/* Action Buttons */}
                          <div className="flex gap-1 sm:gap-2 pt-2 sm:pt-3 border-t">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="flex-1 text-xs sm:text-sm"
                              onClick={() => handleViewListing(listing.id)}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              <span className="hidden xs:inline">View</span>
                              <span className="xs:hidden">👁</span>
                            </Button>
                            
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="flex-1 text-xs sm:text-sm"
                              onClick={() => handleContactSupplier(listing.supplier.id, listing.id)}
                            >
                              <Package className="h-3 w-3 mr-1" />
                              <span className="hidden xs:inline">Contact</span>
                              <span className="xs:hidden">💬</span>
                            </Button>
                            
                            <Button 
                              size="sm" 
                              className="flex-1 text-xs sm:text-sm"
                              disabled={listing.status !== 'AVAILABLE'}
                              onClick={() => handlePlaceOrder(listing.id)}
                            >
                              <ShoppingCart className="h-3 w-3 mr-1" />
                              <span className="hidden xs:inline">Order</span>
                              <span className="xs:hidden">🛒</span>
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                    <div className="py-8 sm:py-12 text-center">
                      <div className="text-gray-500">
                        <Package className="h-8 w-8 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 text-gray-300" />
                        <p className="text-base sm:text-lg font-medium">No listings found</p>
                        <p className="text-xs sm:text-sm">Try adjusting your search criteria or filters</p>
                      </div>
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
