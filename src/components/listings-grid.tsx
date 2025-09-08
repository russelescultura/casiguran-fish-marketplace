'use client'

import { useState, useMemo, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Search, Filter, MapPin, Star, Phone, MessageSquare, Clock, Package, X } from 'lucide-react'

interface Listing {
  id: string
  title: string
  price: number
  unit: string
  quantity: number
  status: string
  freshnessHours: number
  harvestAt: string
  createdAt: string
  photos: {
    id: string
    url: string
    caption?: string
    ordering: number
  }[]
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
}

interface ListingsGridProps {
  listings: Listing[]
}

const sortOptions = [
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'freshness', label: 'Freshness' },
  { value: 'rating', label: 'Supplier Rating' },
  { value: 'newest', label: 'Newest First' }
]

export default function ListingsGrid({ listings }: ListingsGridProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [selectedSpecies, setSelectedSpecies] = useState('all')
  const [maxPrice, setMaxPrice] = useState('')
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null)
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0)

  const filteredAndSortedListings = useMemo(() => {
    let filtered = listings.filter(listing => {
      const matchesSearch = listing.species.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          listing.supplier.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          listing.supplier.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          listing.supplier.city.toLowerCase().includes(searchTerm.toLowerCase())
      
      const matchesSpecies = selectedSpecies === 'all' || listing.species.name === selectedSpecies
      
      const matchesPrice = !maxPrice || maxPrice === '' || listing.price <= parseFloat(maxPrice)
      
      return matchesSearch && matchesSpecies && matchesPrice
    })

    // Sort listings
    switch (sortBy) {
      case 'price-low':
        filtered.sort((a, b) => a.price - b.price)
        break
      case 'price-high':
        filtered.sort((a, b) => b.price - a.price)
        break
      case 'freshness':
        filtered.sort((a, b) => a.freshnessHours - b.freshnessHours)
        break
      case 'rating':
        filtered.sort((a, b) => b.supplier.avgRating - a.supplier.avgRating)
        break
      case 'newest':
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        break
    }

    return filtered
  }, [listings, searchTerm, sortBy, selectedSpecies, maxPrice])

  const uniqueSpecies = useMemo(() => {
    return Array.from(new Set(listings.map(listing => listing.species.name)))
  }, [listings])

  const formatFreshness = (hours: number) => {
    if (hours <= 6) return '≤ 6h'
    if (hours <= 12) return '≤ 12h'
    if (hours <= 24) return '≤ 24h'
    if (hours <= 48) return '≤ 48h'
    return `≤ ${hours}h`
  }

  const getFreshnessColor = (hours: number) => {
    if (hours <= 6) return 'bg-green-100 text-green-800'
    if (hours <= 12) return 'bg-blue-100 text-blue-800'
    if (hours <= 24) return 'bg-yellow-100 text-yellow-800'
    return 'bg-gray-100 text-gray-800'
  }

  const handleContactSupplier = (supplierId: string) => {
    // In real app, this would open contact form or redirect to supplier profile
    console.log(`Contact supplier ${supplierId}`)
  }

  const handleMessageSupplier = (supplierId: string, listingId?: string) => {
    // Navigate to messages with supplier and listing context
    const messageUrl = `/messages?supplier=${supplierId}${listingId ? `&listing=${listingId}` : ''}`
    window.location.href = messageUrl
  }

  const openImageGallery = (listing: Listing) => {
    setSelectedListing(listing)
    setCurrentPhotoIndex(0)
  }

  const closeImageGallery = () => {
    setSelectedListing(null)
    setCurrentPhotoIndex(0)
  }

  const goToPreviousPhoto = () => {
    if (selectedListing && selectedListing.photos && selectedListing.photos.length > 0) {
      setCurrentPhotoIndex(prev => {
        const newIndex = prev === 0 ? selectedListing.photos.length - 1 : prev - 1
        return Math.max(0, Math.min(newIndex, selectedListing.photos.length - 1))
      })
    }
  }

  const goToNextPhoto = () => {
    if (selectedListing && selectedListing.photos && selectedListing.photos.length > 0) {
      setCurrentPhotoIndex(prev => {
        const newIndex = prev === selectedListing.photos.length - 1 ? 0 : prev + 1
        return Math.max(0, Math.min(newIndex, selectedListing.photos.length - 1))
      })
    }
  }

  // Ensure currentPhotoIndex is always valid
  const safeCurrentPhotoIndex = useMemo(() => {
    if (!selectedListing || !selectedListing.photos || selectedListing.photos.length === 0) {
      return 0
    }
    return Math.max(0, Math.min(currentPhotoIndex, selectedListing.photos.length - 1))
  }, [selectedListing, currentPhotoIndex])

  // Handle keyboard events for modal
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      closeImageGallery()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goToPreviousPhoto()
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      goToNextPhoto()
    }
  }

  // Add keyboard event listener when modal is open
  useEffect(() => {
    if (selectedListing) {
      document.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden' // Prevent background scroll
    }
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset' // Restore scroll
    }
  }, [selectedListing])

  return (
    <div className="space-y-6">
      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Search & Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by species, supplier, or location..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div>
              <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
                <SelectTrigger>
                  <SelectValue placeholder="All Species" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Species</SelectItem>
                  {uniqueSpecies.map((species) => (
                    <SelectItem key={species} value={species}>
                      {species}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Input
                placeholder="Max price"
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                min="0"
                step="0.01"
              />
            </div>
            
            <div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sortOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Showing {filteredAndSortedListings.length} of {listings.length} listings
        </p>
      </div>

      {/* Listings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAndSortedListings.map((listing) => (
          <Card key={listing.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{listing.species.name}</CardTitle>
                  <CardDescription className="flex items-center mt-1">
                    <MapPin className="h-3 w-3 mr-1" />
                    {listing.supplier.address}, {listing.supplier.city}
                  </CardDescription>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-green-600">₱{listing.price}</p>
                  <p className="text-sm text-gray-500">per {listing.unit}</p>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Product Images */}
              <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden relative group cursor-pointer" onClick={() => openImageGallery(listing)}>
                {listing.photos && listing.photos.length > 0 ? (
                  <>
                    {/* Main Image */}
                    <img
                      src={listing.photos[0].url}
                      alt={listing.photos[0].caption || listing.species.name}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      onError={(e) => {
                        // Fallback to placeholder if image fails to load
                        const target = e.target as HTMLImageElement
                        target.style.display = 'none'
                        target.nextElementSibling?.classList.remove('hidden')
                      }}
                    />
                    
                    {/* Image Counter */}
                    {listing.photos.length > 1 && (
                      <div className="absolute top-2 right-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded-full">
                        {listing.photos.length} photos
                      </div>
                    )}
                    
                    {/* Hover overlay for multiple images */}
                    {listing.photos.length > 1 && (
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white bg-opacity-90 text-gray-800 px-3 py-1 rounded-full text-sm font-medium">
                          Click to view all photos
                        </div>
                      </div>
                    )}
                    
                    {/* Fallback placeholder */}
                    <div className="hidden absolute inset-0 flex items-center justify-center bg-gray-100">
                      <div className="text-gray-400 text-center">
                        <Package className="h-12 w-12 mx-auto mb-2" />
                        <p className="text-sm">Image Unavailable</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-gray-400 text-center">
                      <Package className="h-12 w-12 mx-auto mb-2" />
                      <p className="text-sm">No Image</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Listing Details */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Status</span>
                  <Badge 
                    variant={listing.status === 'AVAILABLE' ? 'default' : 'secondary'}
                    className={listing.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' : ''}
                  >
                    {listing.status}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Available</span>
                  <span className="text-sm font-medium">{listing.quantity} {listing.unit}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Freshness</span>
                  <Badge 
                    variant="outline"
                    className={getFreshnessColor(listing.freshnessHours)}
                  >
                    {formatFreshness(listing.freshnessHours)}
                  </Badge>
                </div>
              </div>

              {/* Supplier Info */}
              <div className="border-t pt-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-medium text-sm">{listing.supplier.businessName}</p>
                    <p className="text-xs text-gray-600">{listing.supplier.city}, {listing.supplier.province}</p>
                  </div>
                  <div className="flex items-center">
                    <Star className="h-3 w-3 text-yellow-500 mr-1" />
                    <span className="text-sm font-medium">{listing.supplier.avgRating.toFixed(1)}</span>
                    <span className="text-xs text-gray-500 ml-1">({listing.supplier.totalReviews})</span>
                  </div>
                </div>
                
                {listing.supplier.verified && (
                  <div className="mb-3">
                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                      ✓ Verified Supplier
                    </Badge>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => handleContactSupplier(listing.supplier.id)}
                  >
                    <Phone className="h-3 w-3 mr-1" />
                    Contact
                  </Button>
                  <Button
                    size="sm"
                    variant="default"
                    className="flex-1"
                    onClick={() => handleMessageSupplier(listing.supplier.id, listing.id)}
                  >
                    <MessageSquare className="h-3 w-3 mr-1" />
                    Message
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* No Results */}
      {filteredAndSortedListings.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="text-gray-500">
              <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">No listings found</p>
              <p className="text-sm">Try adjusting your search criteria or filters</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* User-Friendly Full-Screen Image Modal */}
      {selectedListing && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col animate-in fade-in duration-200" onClick={closeImageGallery}>
          {/* Header with better UX */}
          <div className="flex items-center justify-between p-4 bg-black bg-opacity-90 text-white backdrop-blur-sm" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center space-x-3">
              <button 
                onClick={closeImageGallery} 
                className="p-3 hover:bg-white hover:bg-opacity-20 rounded-full transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-white focus:ring-opacity-50"
                title="Close (ESC)"
              >
                <X className="h-5 w-5" />
              </button>
              <div>
                <h3 className="text-lg font-semibold">{selectedListing.species.name}</h3>
                <p className="text-sm text-gray-300">Product Photos</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-sm text-gray-300 bg-black bg-opacity-50 px-3 py-1 rounded-full">
                {selectedListing.photos?.length || 0} photos
              </span>
              <button 
                onClick={closeImageGallery}
                className="hidden md:block text-sm text-gray-400 hover:text-white transition-colors"
              >
                Press ESC to close
              </button>
            </div>
          </div>

          {/* Main Image Viewer with better interaction */}
          <div className="flex-1 flex items-center justify-center p-6 relative group" onClick={(e) => e.stopPropagation()}>
            {selectedListing.photos && selectedListing.photos.length > 0 && safeCurrentPhotoIndex < selectedListing.photos.length ? (
              <div className="relative w-full max-w-4xl h-full max-h-[70vh] flex items-center justify-center">
                <img 
                  src={selectedListing.photos[safeCurrentPhotoIndex].url} 
                  alt={selectedListing.photos[safeCurrentPhotoIndex].caption || selectedListing.species.name}
                  className="w-full h-full object-contain rounded-lg shadow-2xl transition-transform duration-200 group-hover:scale-105"
                  style={{ 
                    width: '600px', 
                    height: '400px',
                    maxWidth: '90vw',
                    maxHeight: '70vh'
                  }}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                  }}
                />
                
                {/* Enhanced navigation arrows */}
                {selectedListing.photos.length > 1 && (
                  <>
                    <button 
                      className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-60 hover:bg-opacity-80 text-white p-4 rounded-full transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-white focus:ring-opacity-50 opacity-0 group-hover:opacity-100"
                      onClick={goToPreviousPhoto}
                      title="Previous photo"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <button 
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-60 hover:bg-opacity-80 text-white p-4 rounded-full transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-white focus:ring-opacity-50 opacity-0 group-hover:opacity-100"
                      onClick={goToNextPhoto}
                      title="Next photo"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </>
                )}

                {/* Click anywhere hint */}
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-70 text-white px-4 py-2 rounded-full text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  Click outside to close
                </div>
              </div>
            ) : (
              <div className="text-center text-white">
                <Package className="h-24 w-24 mx-auto mb-4 text-gray-400" />
                <p className="text-lg">No photos available</p>
                <p className="text-sm text-gray-400 mt-2">This product doesn't have any images yet</p>
              </div>
            )}
          </div>

          {/* Enhanced Thumbnail Strip */}
          {selectedListing.photos && selectedListing.photos.length > 1 && (
            <div className="p-4 bg-black bg-opacity-90 backdrop-blur-sm" onClick={(e) => e.stopPropagation()}>
              <div className="flex space-x-3 overflow-x-auto justify-center scrollbar-hide">
                {selectedListing.photos.map((photo, index) => (
                  <div 
                    key={photo.id} 
                    className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer hover:scale-110 group ${
                      index === safeCurrentPhotoIndex ? 'border-white' : 'border-transparent hover:border-white'
                    }`}
                    onClick={() => setCurrentPhotoIndex(index)}
                    title={`Photo ${index + 1}`}
                  >
                    <img 
                      src={photo.url} 
                      alt={photo.caption || `Photo ${index + 1}`} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
                    />
                    <div className={`absolute inset-0 transition-all duration-200 ${
                      index === safeCurrentPhotoIndex ? 'bg-white bg-opacity-20' : 'bg-black bg-opacity-0 group-hover:bg-opacity-20'
                    }`} />
                  </div>
                ))}
              </div>
              <p className="text-center text-gray-400 text-xs mt-2">
                Click thumbnails to view different photos • {safeCurrentPhotoIndex + 1} of {selectedListing.photos.length}
              </p>
            </div>
          )}

          {/* Close button overlay for mobile */}
          <button 
            onClick={closeImageGallery}
            className="md:hidden absolute top-4 right-4 bg-black bg-opacity-70 text-white p-3 rounded-full hover:bg-opacity-90 transition-all duration-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  )
}

