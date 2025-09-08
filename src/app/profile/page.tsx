'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { User, Mail, Phone, MapPin, Building, Shield, Edit, Save, X, Navigation as NavigationIcon, Camera, Trash2, ShoppingCart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import toast from 'react-hot-toast'

// TypeScript declarations for Leaflet
declare global {
  interface Window {
    L: any
  }
}

export default function ProfilePage() {
  const { data: session } = useSession()
  const [isEditing, setIsEditing] = useState(false)
  const [map, setMap] = useState<any>(null)
  const [marker, setMarker] = useState<any>(null)
  const [isMapLoaded, setIsMapLoaded] = useState(false)
  const mapRef = useRef<HTMLDivElement>(null)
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
  const [profileImage, setProfileImage] = useState<File | null>(null)
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isProfileLoaded, setIsProfileLoaded] = useState(false)
  const [isGeocoding, setIsGeocoding] = useState(false)
  const [userDates, setUserDates] = useState({
    createdAt: new Date(),
    lastActive: new Date()
  })

  // Fetch profile data function
  const fetchProfile = async () => {
    try {
      // Always populate basic user data from session
      setFormData(prev => ({
        ...prev,
        name: session?.user?.name || '',
        email: session?.user?.email || '',
        phone: session?.user?.phone || '',
        businessName: session?.user?.businessName || '',
        address: session?.user?.address || session?.user?.supplier?.address || session?.user?.buyer?.address || '',
        city: session?.user?.city || session?.user?.supplier?.city || '',
        province: session?.user?.province || session?.user?.supplier?.province || '',
        lat: session?.user?.lat || session?.user?.supplier?.lat || session?.user?.buyer?.lat || 12.8797,
        lng: session?.user?.lng || session?.user?.supplier?.lng || session?.user?.buyer?.lng || 124.0084
      }))

      // For suppliers, fetch additional supplier data
      if (session?.user?.role === 'SUPPLIER') {
        try {
          const response = await fetch('/api/supplier/profile')
          if (response.ok) {
            const data = await response.json()
            if (data.supplier) {
              setFormData(prev => ({
                ...prev,
                // Use user data from supplier API response
                name: data.supplier.user?.name || prev.name,
                email: data.supplier.user?.email || prev.email,
                phone: data.supplier.user?.phone || prev.phone,
                businessName: data.supplier.user?.businessName || prev.businessName,
                address: data.supplier.address || prev.address,
                city: data.supplier.city || prev.city,
                province: data.supplier.province || prev.province,
                // Only use supplier coordinates if they're valid (not 0,0)
                lat: (data.supplier.lat && data.supplier.lat !== 0) ? data.supplier.lat : prev.lat,
                lng: (data.supplier.lng && data.supplier.lng !== 0) ? data.supplier.lng : prev.lng
              }))
              if (data.supplier.profileImage) {
                setProfileImagePreview(data.supplier.profileImage)
              }
            }
          }
        } catch (supplierError) {
          console.warn('Could not fetch supplier profile:', supplierError)
          // Continue with basic user data
        }
      }
      
      // For buyers, fetch additional buyer data
      if (session?.user?.role === 'BUYER') {
        try {
          console.log('Fetching buyer profile for user:', session.user.id)
          const response = await fetch('/api/buyer/profile')
          console.log('Buyer profile response status:', response.status)
          if (response.ok) {
            const data = await response.json()
            console.log('Buyer profile data:', data)
            if (data.buyer) {
              console.log('Setting form data for buyer with:', {
                city: data.buyer.city,
                province: data.buyer.province,
                address: data.buyer.address,
                userCity: data.buyer.user?.city,
                userProvince: data.buyer.user?.province
              })
              
              setFormData(prev => {
                const newData = {
                  ...prev,
                  // Use user data from buyer API response
                  name: data.buyer.user?.name || prev.name,
                  email: data.buyer.user?.email || prev.email,
                  phone: data.buyer.user?.phone || prev.phone,
                  businessName: data.buyer.user?.businessName || prev.businessName,
                  address: data.buyer.address || prev.address,
                  city: data.buyer.city || prev.city,
                  province: data.buyer.province || prev.province,
                  // Only use buyer coordinates if they're valid (not 0,0)
                  lat: (data.buyer.lat && data.buyer.lat !== 0) ? data.buyer.lat : prev.lat,
                  lng: (data.buyer.lng && data.buyer.lng !== 0) ? data.buyer.lng : prev.lng
                }
                console.log('New form data being set:', newData)
                return newData
              })
              
              // Set profile image preview if available
              if (data.buyer.profileImage) {
                setProfileImagePreview(data.buyer.profileImage)
              }
            }
          } else {
            console.error('Failed to fetch buyer profile:', response.status, response.statusText)
          }
        } catch (buyerError) {
          console.warn('Could not fetch buyer profile:', buyerError)
          // Continue with basic user data
        }
      }
      
      // Fetch user dates from database
      try {
        const userResponse = await fetch('/api/user/dates')
        if (userResponse.ok) {
          const userData = await userResponse.json()
          setUserDates({
            createdAt: new Date(userData.createdAt),
            lastActive: new Date(userData.lastActive)
          })
        }
      } catch (dateError) {
        console.warn('Could not fetch user dates:', dateError)
        // Use current date as fallback
        setUserDates({
          createdAt: new Date(),
          lastActive: new Date()
        })
      }
      
      setIsProfileLoaded(true)
    } catch (error) {
      console.error('Error fetching profile:', error)
      setIsProfileLoaded(true)
    }
  }

  // Initialize map for suppliers and buyers
  useEffect(() => {
    if ((session?.user?.role !== 'SUPPLIER' && session?.user?.role !== 'BUYER') || map || isMapLoaded) return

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
      // Add a delay to ensure DOM is ready and retry if needed
      const tryInitialize = (attempts = 0) => {
        if (attempts > 10) {
          console.error('Failed to initialize map after multiple attempts')
          return
        }
        
        if (mapRef.current) {
          initializeMap()
        } else {
          setTimeout(() => tryInitialize(attempts + 1), 100)
        }
      }
      
      setTimeout(() => tryInitialize(), 100)
    }
    document.head.appendChild(script)

    return () => {
      // Cleanup map instance
      if (map) {
        map.remove()
        setMap(null)
      }
      if (marker) {
        setMarker(null)
      }
      
      // Cleanup scripts
      if (document.head.contains(link)) {
        document.head.removeChild(link)
      }
      if (document.head.contains(script)) {
        document.head.removeChild(script)
      }
    }
  }, [session?.user?.role, map, isMapLoaded])

  // Fetch profile data on component mount
  useEffect(() => {
    if (session?.user) {
      fetchProfile()
    }
  }, [session?.user])

  // Monitor form data changes, especially coordinates
  useEffect(() => {
    console.log('Form data changed:', formData)
  }, [formData])

  // Update map position when coordinates change (but avoid infinite loops)
  useEffect(() => {
    if (map && marker && isMapLoaded) {
      const currentMapCenter = map.getCenter()
      const currentMarkerPos = marker.getLatLng()
      
      // Only update if the coordinates are significantly different
      const latDiff = Math.abs(currentMapCenter.lat - formData.lat)
      const lngDiff = Math.abs(currentMapCenter.lng - formData.lng)
      
      if (latDiff > 0.000001 || lngDiff > 0.000001) {
        console.log('Updating map position from form data:', { lat: formData.lat, lng: formData.lng })
        map.setView([formData.lat, formData.lng], map.getZoom())
        marker.setLatLng([formData.lat, formData.lng])
      }
    }
  }, [formData.lat, formData.lng])

  // Sync map when it's first loaded
  useEffect(() => {
    if (map && marker && isMapLoaded) {
      syncMapWithFormData()
    }
  }, [isMapLoaded, map, marker])

  if (!session?.user) {
    return null
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value }
      if (field === 'lat' || field === 'lng') {
        console.log(`Form data updated - ${field}:`, value)
      }
      return newData
    })
  }

  const updateCoordinates = (lat: number, lng: number) => {
    console.log('Updating coordinates:', { lat, lng })
    
    // Update form data
    setFormData(prev => {
      const newData = { ...prev, lat, lng }
      console.log('New form data after coordinate update:', newData)
      return newData
    })
    
    // Update map and marker position if they exist
    if (map && marker) {
      console.log('Updating map and marker position to:', { lat, lng })
      // Use setTimeout to avoid conflicts with React state updates
      setTimeout(() => {
        if (map && marker) {
          map.setView([lat, lng], map.getZoom())
          marker.setLatLng([lat, lng])
        }
      }, 0)
    }
  }

  const syncMapWithFormData = () => {
    if (map && marker && isMapLoaded) {
      console.log('Syncing map with form data:', { lat: formData.lat, lng: formData.lng })
      map.setView([formData.lat, formData.lng], map.getZoom())
      marker.setLatLng([formData.lat, formData.lng])
    }
  }

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setProfileImage(file)
      const reader = new FileReader()
      reader.onload = (e) => {
        setProfileImagePreview(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const removeProfileImage = () => {
    setProfileImage(null)
    setProfileImagePreview(null)
  }

  const handleDeleteProfile = async () => {
    const profileType = session?.user?.role === 'SUPPLIER' ? 'supplier' : 'buyer'
    if (!confirm(`Are you sure you want to delete your ${profileType} profile? This action cannot be undone.`)) {
      return
    }

    try {
      setIsLoading(true)
      
      let response
      if (session?.user?.role === 'SUPPLIER') {
        response = await fetch('/api/supplier/profile', {
          method: 'DELETE'
        })
      } else if (session?.user?.role === 'BUYER') {
        response = await fetch('/api/buyer/profile', {
          method: 'DELETE'
        })
      } else {
        toast.error('Invalid user role')
        return
      }
      
      if (response.ok) {
        toast.success(`${profileType.charAt(0).toUpperCase() + profileType.slice(1)} profile deleted successfully`)
        // Redirect to home page or refresh session
        window.location.href = '/'
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to delete profile')
      }
    } catch (error) {
      console.error('Error deleting profile:', error)
      toast.error('Failed to delete profile. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setIsLoading(true)
      
      console.log('handleSave called with user role:', session?.user?.role)
      console.log('Session user:', session?.user)
      
      // For suppliers, use the supplier API
      if (session?.user?.role === 'SUPPLIER') {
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
        
        // Debug: Log the coordinates being sent
        console.log('Saving coordinates:', { lat: formData.lat, lng: formData.lng })
        console.log('Form data being sent:', formData)
        
        if (profileImage) {
          formDataToSend.append('profileImage', profileImage)
        }
        
        // Debug: Log the FormData object
        console.log('FormData entries:')
        Array.from(formDataToSend.entries()).forEach(([key, value]) => {
          console.log(`${key}:`, value)
        })
        
        const response = await fetch('/api/supplier/profile', {
          method: 'PUT',
          body: formDataToSend
        })
        
        if (response.ok) {
          const data = await response.json()
          toast.success('Profile updated successfully!')
          setIsEditing(false)
          await fetchProfile()
        } else {
          const error = await response.json()
          toast.error(error.error || 'Failed to update profile')
        }
      } else if (session?.user?.role === 'BUYER') {
        // For buyers, use the buyer profile API
        console.log('Updating buyer profile for user:', session.user.id, 'with role:', session.user.role)
        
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
        
        // Add profile image if selected
        if (profileImage) {
          formDataToSend.append('profileImage', profileImage)
        }
        
        console.log('Form data being sent to buyer API:', {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          businessName: formData.businessName,
          address: formData.address,
          city: formData.city,
          province: formData.province,
          lat: formData.lat,
          lng: formData.lng,
          hasProfileImage: !!profileImage
        })
        
        const response = await fetch('/api/buyer/profile', {
          method: 'PUT',
          body: formDataToSend
        })
        
        console.log('Buyer profile update response status:', response.status)
        
        if (response.ok) {
          const data = await response.json()
          console.log('Buyer profile update success:', data)
          toast.success('Profile updated successfully!')
          setIsEditing(false)
          await fetchProfile()
        } else {
          const error = await response.json()
          console.error('Buyer profile update failed:', error)
          toast.error(error.error || 'Failed to update profile')
        }
      } else {
        // For non-suppliers/non-buyers, update basic user data
        const response = await fetch('/api/user/profile', {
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
        
        if (response.ok) {
          toast.success('Profile updated successfully!')
          setIsEditing(false)
          await fetchProfile()
        } else {
          const error = await response.json()
          toast.error(error.error || 'Failed to update profile')
        }
      }
    } catch (error) {
      console.error('Error updating profile:', error)
      toast.error('Failed to update profile. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    // Reset form data by fetching fresh data from API
    fetchProfile()
    setProfileImage(null)
    setProfileImagePreview(null)
    setIsEditing(false)
  }

  const initializeMap = () => {
    // Check if map ref exists and is mounted
    if (!mapRef.current) {
      console.error('Map ref not available')
      return
    }

    // Check if map already exists
    if (map) {
      console.log('Map already initialized')
      return
    }

    // Ensure Leaflet is available and properly typed
    const L = (window as any).L
    if (!L || !L.map) {
      console.error('Leaflet not properly loaded')
      return
    }

    // Validate coordinates
    if (!formData.lat || !formData.lng || isNaN(formData.lat) || isNaN(formData.lng)) {
      console.error('Invalid coordinates:', formData.lat, formData.lng)
      return
    }
    
    const defaultLocation = [formData.lat, formData.lng]
    
    try {
      const mapInstance = L.map(mapRef.current).setView(defaultLocation, 15)

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(mapInstance)

    // Create marker
    const markerInstance = L.marker(defaultLocation, {
      draggable: true,
      title: 'Your Business Location'
    }).addTo(mapInstance)

    // Custom marker icon
    const customIcon = L.divIcon({
      className: 'custom-marker',
      html: `
        <div style="
          background: #DC2626;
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
      console.log('Marker dragged to:', position)
      updateCoordinates(position.lat, position.lng)
      
      // Reverse geocode to get address
      reverseGeocode(position.lat, position.lng)
    })

    // Update coordinates when map is clicked
    mapInstance.on('click', (event: any) => {
      const { lat, lng } = event.latlng
      console.log('Map clicked at:', { lat, lng })
      
      updateCoordinates(lat, lng)
      
      markerInstance.setLatLng([lat, lng])
      reverseGeocode(lat, lng)
    })

      setMap(mapInstance)
      setMarker(markerInstance)
    } catch (error) {
      console.error('Error initializing map:', error)
    }
  }

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      setIsGeocoding(true)
      console.log('Starting reverse geocoding for:', { lat, lng })
      
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      )
      const data = await response.json()
      
      if (data.address) {
        const address = data.address
        console.log('Reverse geocoding result:', data.address)
        
        // Build a more comprehensive address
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
        
        console.log('Address fields updated:', { 
          address: streetAddress.trim(), 
          city, 
          province 
        })
        
        // Show success message
        toast.success('Address updated automatically from location!')
      } else {
        console.log('No address data received from geocoding service')
        toast.error('Location found but address details unavailable. Please enter manually.')
      }
    } catch (error) {
      console.error('Error reverse geocoding:', error)
      // Show user-friendly error message
      toast.error('Could not automatically update address. Please enter manually.')
    } finally {
      setIsGeocoding(false)
    }
  }

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return <Badge variant="secondary" className="bg-red-100 text-red-800">Admin</Badge>
      case 'SUPPLIER':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-800">Supplier</Badge>
      case 'BUYER':
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Buyer</Badge>
      default:
        return <Badge variant="outline">{role}</Badge>
    }
  }

  const getVerificationStatus = (verified: Date | null | undefined) => {
    if (verified === null || verified === undefined) {
      return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Pending</Badge>
    }
    return <Badge variant="secondary" className="bg-green-100 text-green-800">Verified</Badge>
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
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Profile</h1>
          <p className="text-sm text-gray-600 mt-1 sm:text-base sm:mt-2">
            Manage your account information and settings
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Profile Overview */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader className="p-4 sm:p-6">
                <CardTitle className="flex items-center text-base sm:text-lg">
                  <User className="h-4 w-4 mr-2 sm:h-5 sm:w-5" />
                  Account Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0">
                <div className="text-center">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 bg-ocean-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4 overflow-hidden">
                    {profileImagePreview ? (
                      <img 
                        src={profileImagePreview} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="h-10 w-10 sm:h-12 sm:w-12 text-ocean-600" />
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold">{session.user.name}</h3>
                  <p className="text-xs sm:text-sm text-gray-600">{session.user.email}</p>
                  {session.user.businessName && (
                    <p className="text-xs sm:text-sm text-gray-600 font-medium">{session.user.businessName}</p>
                  )}
                  <div className="mt-2">
                    {getRoleBadge(session.user.role)}
                  </div>
                </div>

                <div className="space-y-2 sm:space-y-3 pt-3 sm:pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm text-gray-600">Email Status</span>
                    {getVerificationStatus(session.user.emailVerified)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm text-gray-600">Phone Status</span>
                    {getVerificationStatus(session.user.phoneVerified)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm text-gray-600">Member Since</span>
                    <span className="text-xs sm:text-sm text-gray-900">
                      {userDates.createdAt.toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm text-gray-600">Last Active</span>
                    <span className="text-xs sm:text-sm text-gray-900">
                      {userDates.lastActive.toLocaleDateString()}
                    </span>
                  </div>
                    
                  {/* Delete Profile Button for Suppliers */}
                  {session.user.role === 'SUPPLIER' && (
                    <div className="pt-2 sm:pt-3 border-t">
                      <Button
                        variant="destructive"
                        size="sm"
                        className="w-full text-xs sm:text-sm h-8 sm:h-9"
                        onClick={handleDeleteProfile}
                      >
                        <Trash2 className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Delete Supplier Profile</span>
                        <span className="sm:hidden">Delete Profile</span>
                      </Button>
                    </div>
                  )}
                  
                  {/* Delete Profile Button for Buyers */}
                  {session.user.role === 'BUYER' && (
                    <div className="pt-2 sm:pt-3 border-t">
                      <Button
                        variant="destructive"
                        size="sm"
                        className="w-full text-xs sm:text-sm h-8 sm:h-9"
                        onClick={handleDeleteProfile}
                      >
                        <Trash2 className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Delete Buyer Profile</span>
                        <span className="sm:hidden">Delete Profile</span>
                      </Button>
                    </div>
                  )}
                    
                  {/* Become Supplier Button for Non-Suppliers */}
                  {session.user.role !== 'SUPPLIER' && (
                    <div className="pt-2 sm:pt-3 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full text-xs sm:text-sm h-8 sm:h-9"
                        onClick={() => window.location.href = '/supplier/setup'}
                      >
                        <Building className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Become a Supplier</span>
                        <span className="sm:hidden">Become Supplier</span>
                      </Button>
                    </div>
                  )}
                  
                  {/* Become Buyer Button for Non-Buyers */}
                  {session.user.role !== 'BUYER' && (
                    <div className="pt-2 sm:pt-3 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full text-xs sm:text-sm h-8 sm:h-9"
                        onClick={() => window.location.href = '/buyer/setup'}
                      >
                        <ShoppingCart className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Become a Buyer</span>
                        <span className="sm:hidden">Become Buyer</span>
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Profile Details */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="p-4 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base sm:text-lg">Profile Information</CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      Update your personal and business information
                    </CardDescription>
                  </div>
                  {!isEditing ? (
                    <Button variant="outline" onClick={() => setIsEditing(true)} className="text-xs sm:text-sm h-8 sm:h-9">
                      <Edit className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                      <span className="hidden sm:inline">Edit Profile</span>
                      <span className="sm:hidden">Edit</span>
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={handleCancel} className="text-xs sm:text-sm h-8 sm:h-9">
                        <X className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        Cancel
                      </Button>
                      <Button variant="default" onClick={handleSave} disabled={isLoading} className="text-xs sm:text-sm h-8 sm:h-9">
                        <Save className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        {isLoading ? 'Saving...' : 'Save Changes'}
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-0">
                <div className="space-y-4 sm:space-y-6">
                  {/* Personal Information */}
                  <div>
                    <h4 className="font-medium text-xs sm:text-sm text-gray-700 mb-2 sm:mb-3">Personal Information</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                          Full Name
                        </label>
                        <Input
                          value={formData.name}
                          onChange={(e) => handleInputChange('name', e.target.value)}
                          disabled={!isEditing}
                          placeholder="Enter your full name"
                          className="text-sm sm:text-base"
                        />
                      </div>
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                          Email Address
                        </label>
                        <Input
                          value={formData.email}
                          onChange={(e) => handleInputChange('email', e.target.value)}
                          disabled={!isEditing}
                          type="email"
                          placeholder="Enter your email"
                          className="text-sm sm:text-base"
                        />
                      </div>
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                          Phone Number
                        </label>
                        <Input
                          value={formData.phone}
                          onChange={(e) => handleInputChange('phone', e.target.value)}
                          disabled={!isEditing}
                          placeholder="Enter your phone number"
                          className="text-sm sm:text-base"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Profile Image Upload */}
                  <div>
                    <h4 className="font-medium text-xs sm:text-sm text-gray-700 mb-2 sm:mb-3">Profile Image</h4>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                      {/* Current/Preview Image */}
                      <div className="relative flex justify-center sm:justify-start">
                        <div className="w-20 h-20 sm:w-24 sm:h-24 bg-ocean-100 rounded-full flex items-center justify-center overflow-hidden">
                          {profileImagePreview ? (
                            <img 
                              src={profileImagePreview} 
                              alt="Profile preview" 
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="h-10 w-10 sm:h-12 sm:w-12 text-ocean-600" />
                          )}
                        </div>
                        
                        {/* Remove button for preview */}
                        {isEditing && profileImagePreview && (
                          <button
                            type="button"
                            onClick={removeProfileImage}
                            className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                          >
                            <Trash2 className="h-2 w-2 sm:h-3 sm:w-3" />
                          </button>
                        )}
                      </div>

                      {/* Upload Controls */}
                      {isEditing && (
                        <div className="flex-1">
                          <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                            Upload New Image
                          </label>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <input
                              type="file"
                              id="profile-image"
                              accept="image/*"
                              onChange={handleImageChange}
                              className="hidden"
                            />
                            <label
                              htmlFor="profile-image"
                              className="cursor-pointer inline-flex items-center px-2 sm:px-3 py-2 border border-gray-300 rounded-md shadow-sm text-xs sm:text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ocean-500"
                            >
                              <Camera className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                              Choose Image
                            </label>
                            <span className="text-xs text-gray-500">
                              JPG, PNG up to 5MB
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Business Information */}
                  {(session.user.role === 'SUPPLIER' || session.user.role === 'BUYER') && (
                    <div>
                      <h4 className="font-medium text-xs sm:text-sm text-gray-700 mb-2 sm:mb-3 flex items-center">
                        <Building className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        Business Information
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                        <div>
                          <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                            Business Name
                          </label>
                          <Input
                            value={formData.businessName}
                            onChange={(e) => handleInputChange('businessName', e.target.value)}
                            disabled={!isEditing}
                            placeholder="Enter business name"
                            className="text-sm sm:text-base"
                          />
                        </div>
                        <div>
                          <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                            Address
                          </label>
                          <Input
                            value={formData.address}
                            onChange={(e) => handleInputChange('address', e.target.value)}
                            disabled={!isEditing}
                            placeholder="Enter business address"
                            className="text-sm sm:text-base"
                          />
                          {isGeocoding && (
                            <p className="text-xs text-blue-600 mt-1 flex items-center">
                              <NavigationIcon className="h-3 w-3 mr-1 animate-pulse" />
                              Updating address from location...
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                            City
                          </label>
                          <Input
                            value={formData.city}
                            onChange={(e) => handleInputChange('city', e.target.value)}
                            disabled={!isEditing}
                            placeholder="Enter city"
                            className="text-sm sm:text-base"
                          />
                          {isGeocoding && (
                            <p className="text-xs text-blue-600 mt-1 flex items-center">
                              <NavigationIcon className="h-3 w-3 mr-1 animate-pulse" />
                              Updating city...
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                            Province
                          </label>
                          <Input
                            value={formData.province}
                            onChange={(e) => handleInputChange('province', e.target.value)}
                            disabled={!isEditing}
                            placeholder="Enter province"
                            className="text-sm sm:text-base"
                          />
                          {isGeocoding && (
                            <p className="text-xs text-blue-600 mt-1 flex items-center">
                              <NavigationIcon className="h-3 w-3 mr-1 animate-pulse" />
                              Updating province...
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Map Location for Suppliers and Buyers */}
                  {(session.user.role === 'SUPPLIER' || session.user.role === 'BUYER') && (
                    <div>
                      <h4 className="font-medium text-xs sm:text-sm text-gray-700 mb-2 sm:mb-3 flex items-center">
                        <MapPin className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                        Location
                      </h4>
                      <div className="space-y-3 sm:space-y-4">
                        {/* Coordinates Display */}
                        <div className="grid grid-cols-2 gap-2 sm:gap-4 p-2 sm:p-3 bg-gray-50 rounded-lg">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Latitude
                            </label>
                            <p className="text-xs sm:text-sm font-mono text-gray-900">
                              {formData.lat.toFixed(6)}
                            </p>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Longitude
                            </label>
                            <p className="text-xs sm:text-sm font-mono text-gray-900">
                              {formData.lng.toFixed(6)}
                            </p>
                          </div>
                        </div>
                        
                        {/* Real-time Coordinate Updates */}
                        <div className="p-2 bg-green-50 rounded text-xs text-green-700 border border-green-200">
                          <strong>📍 Live Coordinates:</strong> 
                          <br />
                          Lat: <span className="font-mono">{formData.lat.toFixed(6)}</span> | 
                          Lng: <span className="font-mono">{formData.lng.toFixed(6)}</span>
                        </div>

                        {/* Map Instructions */}
                        <div className="text-xs sm:text-sm text-gray-600 space-y-1 sm:space-y-2">
                          <p className="flex items-center">
                            <NavigationIcon className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2 text-blue-600" />
                            <strong>Click on the map</strong> to set your location
                          </p>
                          <p className="flex items-center">
                            <MapPin className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2 text-red-600" />
                            <strong>Drag the red pin</strong> to adjust location precisely
                          </p>
                          <p className="text-xs text-gray-500">
                            Your address will be automatically filled based on the selected location
                          </p>
                          {isGeocoding && (
                            <div className="p-2 bg-blue-50 rounded border border-blue-200">
                              <p className="text-xs text-blue-700 flex items-center">
                                <NavigationIcon className="h-3 w-3 mr-1 animate-spin" />
                                <strong>Updating address...</strong> Please wait while we fetch location details
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Map Container */}
                        <div className="relative">
                          <div 
                            ref={mapRef} 
                            className="w-full h-48 sm:h-64 rounded-lg border-2 border-gray-200"
                            style={{ minHeight: '192px' }}
                          >
                            {!isMapLoaded && (
                              <div className="flex items-center justify-center h-full bg-gray-100 rounded-lg">
                                <div className="text-center">
                                  <div className="animate-spin rounded-full h-4 w-4 sm:h-6 sm:w-6 border-b-2 border-blue-600 mx-auto mb-1 sm:mb-2"></div>
                                  <p className="text-xs text-gray-600">Loading map...</p>
                                </div>
                              </div>
                            )}
                          </div>
                          
                          {/* Map Controls */}
                          {isMapLoaded && (
                            <div className="absolute top-1 right-1 sm:top-2 sm:right-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="bg-white shadow-md h-7 w-7 sm:h-8 sm:w-8 p-0"
                                onClick={() => {
                                  if (map && marker) {
                                    map.setView([formData.lat, formData.lng], 15)
                                  }
                                }}
                              >
                                <NavigationIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                            </div>
                          )}
                        </div>

                        {/* Location Tips */}
                        <div className="p-2 sm:p-3 bg-blue-50 rounded-lg">
                          <h5 className="text-xs sm:text-sm font-medium text-blue-900 mb-1 sm:mb-2">📍 Location Tips</h5>
                          <ul className="text-xs text-blue-800 space-y-1">
                            <li>• Place the pin at your exact location</li>
                            <li>• This helps with accurate delivery and pickup services</li>
                            <li>• Accurate location improves your experience on the platform</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Security Information */}
                  <div>
                    <h4 className="font-medium text-xs sm:text-sm text-gray-700 mb-2 sm:mb-3 flex items-center">
                      <Shield className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2" />
                      Security & Verification
                    </h4>
                    <div className="space-y-2 sm:space-y-3">
                      <div className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center">
                          <Mail className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2 text-gray-500" />
                          <span className="text-xs sm:text-sm">Email Verification</span>
                        </div>
                        {getVerificationStatus(session.user.emailVerified)}
                      </div>
                      <div className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center">
                          <Phone className="h-3 w-3 mr-1 sm:h-4 sm:w-4 sm:mr-2 text-gray-500" />
                          <span className="text-xs sm:text-sm">Phone Verification</span>
                        </div>
                        {getVerificationStatus(session.user.phoneVerified)}
                      </div>
                    </div>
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
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
