'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { User, Mail, Phone, MapPin, Building, Save, Navigation as NavigationIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import toast from 'react-hot-toast'

export default function BuyerSetupPage() {
  const { data: session, update } = useSession()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [isMapLoaded, setIsMapLoaded] = useState(false)
  const [map, setMap] = useState<any>(null)
  const [marker, setMarker] = useState<any>(null)
  const [isGeocoding, setIsGeocoding] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    businessName: '',
    address: '',
    city: '',
    province: '',
    lat: 12.8797,
    lng: 124.0084
  })

  useEffect(() => {
    if (!session?.user) {
      router.push('/signin')
      return
    }

    // If user is already a buyer, redirect to dashboard
    if (session.user.role === 'BUYER') {
      router.push('/buyer/dashboard')
      return
    }

    // Pre-populate form with existing user data
    setFormData(prev => ({
      ...prev,
      name: session.user.name || '',
      email: session.user.email || '',
      phone: session.user.phone || '',
      businessName: session.user.businessName || '',
      address: session.user.address || '',
      city: session.user.city || '',
      province: session.user.province || '',
      lat: session.user.lat || 12.8797,
      lng: session.user.lng || 124.0084
    }))

    // Load map
    loadMap()
  }, [session, router])

  const loadMap = () => {
    // Load Leaflet CSS
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
    link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='
    link.crossOrigin = ''
    document.head.appendChild(link)

    // Load Leaflet JavaScript
    const script = document.createElement('script')
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='
    script.crossOrigin = ''
    script.onload = () => {
      setIsMapLoaded(true)
      initializeMap()
    }
    document.head.appendChild(script)
  }

  const initializeMap = () => {
    if (!(window as any).L) return

    const L = (window as any).L
    const mapInstance = L.map('map').setView([formData.lat, formData.lng], 15)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(mapInstance)

    const markerInstance = L.marker([formData.lat, formData.lng], {
      draggable: true,
      title: 'Your Business Location'
    }).addTo(mapInstance)

    // Custom marker icon
    const customIcon = L.divIcon({
      className: 'custom-marker',
      html: `
        <div style="
          background: #10B981;
          width: 24px;
          height: 24px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 2px solid white;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        ">
          <div style="
            background: white;
            width: 8px;
            height: 8px;
            border-radius: 50%;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
          "></div>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 24]
    })

    markerInstance.setIcon(customIcon)

    // Update coordinates when marker is dragged
    markerInstance.on('dragend', (event: any) => {
      const position = event.target.getLatLng()
      updateCoordinates(position.lat, position.lng)
      reverseGeocode(position.lat, position.lng)
    })

    // Update coordinates when map is clicked
    mapInstance.on('click', (event: any) => {
      const { lat, lng } = event.latlng
      updateCoordinates(lat, lng)
      markerInstance.setLatLng([lat, lng])
      reverseGeocode(lat, lng)
    })

    setMap(mapInstance)
    setMarker(markerInstance)
  }

  const updateCoordinates = (lat: number, lng: number) => {
    setFormData(prev => ({ ...prev, lat, lng }))
  }

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      setIsGeocoding(true)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      )
      const data = await response.json()
      
      if (data.address) {
        const address = data.address
        const streetAddress = [
          address.house_number,
          address.road,
          address.suburb
        ].filter(Boolean).join(' ')
        
        const city = address.city || address.town || address.village || address.county || ''
        const province = address.state || address.province || ''
        
        setFormData(prev => ({
          ...prev,
          address: streetAddress.trim() || prev.address,
          city: city || prev.city,
          province: province || prev.province
        }))
        
        toast.success('Address updated automatically from location!')
      }
    } catch (error) {
      console.error('Error reverse geocoding:', error)
      toast.error('Could not automatically update address. Please enter manually.')
    } finally {
      setIsGeocoding(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name || !formData.email || !formData.address) {
      toast.error('Please fill in all required fields')
      return
    }

    try {
      setIsLoading(true)

      // First update user data
      const userResponse = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          businessName: formData.businessName,
          address: formData.address,
          city: formData.city,
          province: formData.province,
          lat: formData.lat,
          lng: formData.lng
        })
      })

      if (!userResponse.ok) {
        throw new Error('Failed to update user profile')
      }

      // Then create buyer profile
      const buyerResponse = await fetch('/api/buyer/profile', {
        method: 'PUT',
        body: (() => {
          const formDataToSend = new FormData()
          formDataToSend.append('name', formData.name)
          formDataToSend.append('email', formData.email)
          formDataToSend.append('phone', formData.phone)
          formDataToSend.append('businessName', formData.businessName)
          formDataToSend.append('address', formData.address)
          formDataToSend.append('city', formData.city)
          formDataToSend.append('province', formData.province)
          formDataToSend.append('lat', formData.lat.toString())
          formDataToSend.append('lng', formData.lng.toString())
          return formDataToSend
        })()
      })

      if (!buyerResponse.ok) {
        throw new Error('Failed to create buyer profile')
      }

      // Update user role to BUYER
      const roleResponse = await fetch('/api/users/' + session?.user?.id, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: 'BUYER' })
      })

      if (!roleResponse.ok) {
        throw new Error('Failed to update user role')
      }

      toast.success('Buyer profile created successfully!')
      
      // Update session and redirect
      await update()
      router.push('/buyer/dashboard')
    } catch (error) {
      console.error('Error creating buyer profile:', error)
      toast.error('Failed to create buyer profile. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (!session?.user) {
    return null
  }

  return (
    <SidebarProvider>
      <FishMartSidebar variant="inset" />
      <SidebarInset>
        <FishMartHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Become a Buyer</h1>
          <p className="text-gray-600 mt-2">
            Set up your buyer profile to start purchasing fresh fish from local suppliers
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Form Fields */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    Personal Information
                  </CardTitle>
                  <CardDescription>
                    Enter your personal details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name *
                    </label>
                    <Input
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      placeholder="Enter your full name"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address *
                    </label>
                    <Input
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      type="email"
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number
                    </label>
                    <Input
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      placeholder="Enter your phone number"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Building className="h-5 w-5 mr-2" />
                    Business Information
                  </CardTitle>
                  <CardDescription>
                    Enter your business details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Business Name
                    </label>
                    <Input
                      value={formData.businessName}
                      onChange={(e) => handleInputChange('businessName', e.target.value)}
                      placeholder="Enter business name (optional)"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address *
                    </label>
                    <Input
                      value={formData.address}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      placeholder="Enter your address"
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        City
                      </label>
                      <Input
                        value={formData.city}
                        onChange={(e) => handleInputChange('city', e.target.value)}
                        placeholder="Enter city"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Province
                      </label>
                      <Input
                        value={formData.province}
                        onChange={(e) => handleInputChange('province', e.target.value)}
                        placeholder="Enter province"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Map and Location */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <MapPin className="h-5 w-5 mr-2" />
                    Location
                  </CardTitle>
                  <CardDescription>
                    Set your location on the map
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-lg">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Latitude
                      </label>
                      <p className="text-sm font-mono text-gray-900">
                        {formData.lat.toFixed(6)}
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Longitude
                      </label>
                      <p className="text-sm font-mono text-gray-900">
                        {formData.lng.toFixed(6)}
                      </p>
                    </div>
                  </div>

                  <div className="text-sm text-gray-600 space-y-2">
                    <p className="flex items-center">
                      <NavigationIcon className="h-4 w-4 mr-2 text-blue-600" />
                      <strong>Click on the map</strong> to set your location
                    </p>
                    <p className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2 text-green-600" />
                      <strong>Drag the green pin</strong> to adjust location precisely
                    </p>
                  </div>

                  <div 
                    id="map" 
                    className="w-full h-64 rounded-lg border-2 border-gray-200"
                    style={{ minHeight: '256px' }}
                  >
                    {!isMapLoaded && (
                      <div className="flex items-center justify-center h-full bg-gray-100 rounded-lg">
                        <div className="text-center">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600 mx-auto mb-2"></div>
                          <p className="text-xs text-gray-600">Loading map...</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {isGeocoding && (
                    <div className="p-2 bg-blue-50 rounded text-xs text-blue-700 border border-blue-200">
                      <p className="flex items-center">
                        <NavigationIcon className="h-3 w-3 mr-1 animate-spin" />
                        <strong>Updating address...</strong> Please wait while we fetch location details
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Ready to Start?</CardTitle>
                  <CardDescription>
                    Complete your buyer profile to access fresh fish from local suppliers
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    type="submit"
                    className="w-full"
                    variant="default"
                    disabled={isLoading}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {isLoading ? 'Creating Profile...' : 'Create Buyer Profile'}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
