'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Search, Filter, MapPin, Package, Star, Clock, Truck, ShoppingCart, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import InteractiveMap from '@/components/interactive-map'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import toast from 'react-hot-toast'

interface Listing {
  id: string
  title: string
  price: number
  unit: string
  quantity: number
  status: string
  freshnessHours: number
  harvestAt: string
  photos?: Array<{
    id: string
    url: string
    caption?: string
    ordering: number
  }>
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

interface Supplier {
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
  activeListings: number
  lastActive: string
  listings: Listing[]
}

export default function MapPage() {
  const { data: session } = useSession()
  const [listings, setListings] = useState<Listing[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  // selectedCategory removed since Species model doesn't have category field
  const [filteredListings, setFilteredListings] = useState<Listing[]>([])
  const [buyerLocation, setBuyerLocation] = useState<{lat: number; lng: number} | null>(null)

  useEffect(() => {
    if (session?.user) {
      fetchMapData()
      fetchBuyerProfile()
    }
  }, [session?.user])
  
  const fetchBuyerProfile = async () => {
    if (session?.user?.role !== 'BUYER') return
    
    try {
      console.log('Fetching buyer profile for location data...')
      const response = await fetch('/api/buyer/profile')
      
      if (response.ok) {
        const data = await response.json()
        console.log('Buyer profile data received:', data)
        
        if (data.buyer && data.buyer.lat && data.buyer.lng) {
          // Only use coordinates if they're valid (not 0,0)
          const lat = parseFloat(data.buyer.lat)
          const lng = parseFloat(data.buyer.lng)
          
          if (lat !== 0 && lng !== 0) {
            console.log('Setting buyer location from profile:', { lat, lng })
            setBuyerLocation({ lat, lng })
          } else {
            console.log('Buyer profile has invalid coordinates (0,0)')
          }
        } else {
          console.log('No valid location data in buyer profile')
        }
      } else {
        console.error('Failed to fetch buyer profile:', response.status, response.statusText)
      }
    } catch (error) {
      console.error('Error fetching buyer profile:', error)
    }
  }

  useEffect(() => {
    // Filter listings based on search criteria
    const filtered = listings.filter(listing => {
      const matchesSearch = listing.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           listing.supplier.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           listing.species.name.toLowerCase().includes(searchTerm.toLowerCase())
      
      const matchesPrice = !maxPrice || listing.price <= parseFloat(maxPrice)
      
      // const matchesCategory = !selectedCategory || listing.species.category === selectedCategory
      
      return matchesSearch && matchesPrice
    })
    
    console.log('Filtered listings:', filtered.length)
    setFilteredListings(filtered)
    
    // Group listings by supplier for map display
    const supplierMap = new Map<string, Supplier>()
    
    filtered.forEach(listing => {
      const supplierId = listing.supplier.id
      if (!supplierMap.has(supplierId)) {
        supplierMap.set(supplierId, {
          ...listing.supplier,
          activeListings: 0,
          lastActive: 'Recently',
          listings: []
        })
      }
      
      const supplier = supplierMap.get(supplierId)!
      supplier.activeListings++
      supplier.listings.push(listing)
      
      // Update last active based on listing creation time
      const listingDate = new Date(listing.createdAt)
      const now = new Date()
      const diffHours = Math.floor((now.getTime() - listingDate.getTime()) / (1000 * 60 * 60))
      
      if (diffHours < 1) {
        supplier.lastActive = 'Just now'
      } else if (diffHours < 24) {
        supplier.lastActive = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
      } else {
        const diffDays = Math.floor(diffHours / 24)
        supplier.lastActive = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
      }
    })
    
    const suppliersArray = Array.from(supplierMap.values())
    console.log('Suppliers for map:', suppliersArray.length, suppliersArray)
    setSuppliers(suppliersArray)
  }, [listings, searchTerm, maxPrice])

  const fetchMapData = async () => {
    try {
      setIsLoading(true)
      
      console.log('Fetching map data...')
      // Fetch all listings initially to see what exists
      const response = await fetch('/api/listings/buyer?showAll=true')
      
      if (response.ok) {
        const data = await response.json()
        console.log('Map data received:', data)
        setListings(data.listings)
      } else {
        console.error('Failed to fetch map data:', response.status, response.statusText)
        toast.error('Failed to load map data')
      }
    } catch (error) {
      console.error('Error fetching map data:', error)
      toast.error('Failed to load map data')
    } finally {
      setIsLoading(false)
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

  const clearFilters = () => {
    setSearchTerm('')
    setMaxPrice('')
    // setSelectedCategory('') // This line is removed
  }



  if (!session?.user) {
    return null
  }

  if (session.user.role === 'SUPPLIER') {
    window.location.href = '/supplier/dashboard'
    return null
  }

  if (session.user.role === 'ADMIN') {
    window.location.href = '/admin'
    return null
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
              {/* Header */}
              <div className="mb-4 sm:mb-6">
                <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Interactive Fish Map</h1>
                <p className="text-sm text-gray-600 mt-1 sm:text-base sm:mt-2">
                  Find fresh fish suppliers near you with real-time location and inventory data
                </p>
              </div>

              {/* Search and Filters */}
              <div className="mb-4 sm:mb-6">
                <Card>
                  <CardHeader className="p-4 sm:p-6">
                    <CardTitle className="flex items-center text-lg sm:text-xl">
                      <Search className="h-4 w-4 mr-2 sm:h-5 sm:w-5" />
                      Find Fresh Fish
                    </CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      Search for fish suppliers near you and filter by species, price, and freshness
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 pt-0">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                      <div className="sm:col-span-2">
                        <Input
                          placeholder="Search by species, supplier, or location..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full text-sm sm:text-base"
                        />
                      </div>
                      <div>
                        <Input
                          placeholder="Max price per kg"
                          type="number"
                          value={maxPrice}
                          onChange={(e) => setMaxPrice(e.target.value)}
                          className="w-full text-sm sm:text-base"
                        />
                      </div>
                      <div>
                        <Button 
                          className="w-full text-sm sm:text-base" 
                          variant="default"
                          onClick={clearFilters}
                        >
                          <Filter className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                          <span className="hidden sm:inline">Clear Filters</span>
                          <span className="sm:hidden">Clear</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Interactive Map */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                {/* Sidebar */}
                <div className="space-y-4 sm:space-y-6 order-1 lg:order-2">
                  {/* Quick Stats */}
                  <Card>
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="text-base sm:text-lg">Market Overview</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 pt-0 space-y-2 sm:space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm text-gray-600">Active Suppliers</span>
                        <span className="font-semibold text-sm sm:text-base">{suppliers.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm text-gray-600">Available Listings</span>
                        <span className="font-semibold text-sm sm:text-base">{filteredListings.filter(l => l.status === 'AVAILABLE').length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm text-gray-600">Fish Species</span>
                        <span className="font-semibold text-sm sm:text-base">{new Set(filteredListings.map(l => l.species.name)).size}</span>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Recent Listings */}
                  <Card>
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="text-base sm:text-lg">Recent Listings</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 pt-0">
                      {isLoading ? (
                        <div className="space-y-2 sm:space-y-3">
                          {[1, 2, 3].map((i) => (
                            <div key={i} className="p-2 sm:p-3 bg-gray-50 rounded-lg animate-pulse">
                              <div className="h-3 sm:h-4 bg-gray-200 rounded mb-1 sm:mb-2"></div>
                              <div className="h-2 sm:h-3 bg-gray-200 rounded w-2/3"></div>
                            </div>
                          ))}
                        </div>
                      ) : filteredListings.length > 0 ? (
                        <div className="space-y-2 sm:space-y-3">
                          {filteredListings.slice(0, 5).map((listing) => (
                            <div key={listing.id} className="p-2 sm:p-3 bg-gray-50 rounded-lg">
                              <div className="flex justify-between items-start mb-1 sm:mb-2">
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-xs sm:text-sm truncate">{listing.title}</p>
                                  <p className="text-xs text-gray-600 truncate">
                                    {listing.supplier.businessName} • {listing.supplier.city}
                                  </p>
                                </div>
                                <span className="text-xs sm:text-sm font-semibold text-green-600 ml-2">
                                  ₱{listing.price.toLocaleString()}/kg
                                </span>
                              </div>
                              <div className="flex items-center justify-between mb-2">
                                {getFreshnessBadge(listing.freshnessHours)}
                                <span className="text-xs text-gray-500">
                                  {listing.quantity}kg
                                </span>
                              </div>
                              <div className="flex gap-1 sm:gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-xs h-6 sm:h-7 flex-1"
                                  onClick={() => handleViewListing(listing.id)}
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  <span className="hidden sm:inline">View</span>
                                </Button>
                                <Button
                                  size="sm"
                                  variant="default"
                                  className="text-xs h-6 sm:h-7 flex-1"
                                  disabled={listing.status !== 'AVAILABLE'}
                                  onClick={() => handlePlaceOrder(listing.id)}
                                >
                                  <ShoppingCart className="h-3 w-3 mr-1" />
                                  <span className="hidden sm:inline">Order</span>
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-4 sm:py-6">
                          <Package className="h-6 w-6 sm:h-8 sm:w-8 text-gray-300 mx-auto mb-2" />
                          <p className="text-xs sm:text-sm text-gray-500">No listings found</p>
                          <p className="text-xs text-gray-400">Try adjusting your filters</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Quick Actions */}
                  <Card>
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="text-base sm:text-lg">Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 pt-0 space-y-2 sm:space-y-3">
                      <Button
                        variant="outline"
                        className="w-full text-xs sm:text-sm h-8 sm:h-10"
                        onClick={() => window.location.href = '/buyer/dashboard'}
                      >
                        <Package className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden sm:inline">View All Listings</span>
                        <span className="sm:hidden">All Listings</span>
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full text-xs sm:text-sm h-8 sm:h-10"
                        onClick={() => window.location.href = '/orders'}
                      >
                        <ShoppingCart className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden sm:inline">My Orders</span>
                        <span className="sm:hidden">Orders</span>
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full text-xs sm:text-sm h-8 sm:h-10"
                        onClick={() => window.location.href = '/messages'}
                      >
                        <Package className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Messages</span>
                        <span className="sm:hidden">Messages</span>
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {/* Map */}
                <div className="lg:col-span-2 order-2 lg:order-1">
                  <InteractiveMap suppliers={suppliers} buyerLocation={buyerLocation} />
                </div>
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
