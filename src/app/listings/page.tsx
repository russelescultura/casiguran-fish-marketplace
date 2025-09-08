'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { redirect } from 'next/navigation'
import ListingsGrid from '@/components/listings-grid'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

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

export default function ListingsPage() {
  const { data: session, status } = useSession()
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'loading') return

    if (!session?.user) {
      redirect('/auth/signin')
      return
    }

    if (session.user.role === 'SUPPLIER') {
      redirect('/supplier/dashboard')
      return
    }

    if (session.user.role === 'ADMIN') {
      redirect('/admin')
      return
    }

    // Fetch listings from API
    const fetchListings = async () => {
      try {
        setLoading(true)
        console.log('Fetching listings from API...')
        const response = await fetch('/api/listings/buyer')
        
        if (!response.ok) {
          throw new Error('Failed to fetch listings')
        }
        
        const data = await response.json()
        console.log('Listings API response:', data)
        
        // Debug: Check if photos are included
        if (data.listings && data.listings.length > 0) {
          console.log('First listing photos:', data.listings[0].photos)
        }
        
        setListings(data.listings || [])
        setError(null)
      } catch (err) {
        console.error('Error fetching listings:', err)
        setError(err instanceof Error ? err.message : 'Failed to fetch listings')
        setListings([])
      } finally {
        setLoading(false)
      }
    }

    fetchListings()
  }, [session, status])

  if (status === 'loading' || loading) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="px-3 sm:px-4 lg:px-6">
                <div className="max-w-7xl mx-auto w-full">
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                      <p className="text-gray-600">Loading listings...</p>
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

  if (error) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="px-3 sm:px-4 lg:px-6">
                <div className="max-w-7xl mx-auto w-full">
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <div className="text-red-500 text-6xl mb-4">⚠️</div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Listings</h2>
                      <p className="text-gray-600 mb-4">{error}</p>
                      <button 
                        onClick={() => window.location.reload()} 
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Try Again
                      </button>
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
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Fish Listings</h1>
                  <p className="text-gray-600 mt-2">
                    Browse fresh fish from local suppliers in Casiguran, Sorsogon
                  </p>
                </div>
                <button 
                  onClick={() => window.location.reload()} 
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Refresh
                </button>
              </div>
              
              <ListingsGrid listings={listings} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
