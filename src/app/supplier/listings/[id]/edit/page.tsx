'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { ArrowLeft, Save, X, Package, Clock, Truck, Shield, FileText, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import toast from 'react-hot-toast'

interface Species {
  id: string
  name: string
  slug: string
}

interface Listing {
  id: string
  species: Species
  grade: string
  pricePerKg: number
  minOrderKg: number
  availableKg: number
  status: string
  harvestAt: string
  freshnessHours: number
  expiresAt: string
  supportsDelivery: boolean
  supportsPickup: boolean
  deliveryFee?: number
  pickupLocation?: string
  contactInfo?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export default function EditListingPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const [listing, setListing] = useState<Listing | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    grade: '',
    pricePerKg: '',
    minOrderKg: '',
    availableKg: '',
    harvestAt: '',
    freshnessHours: '',
    status: 'AVAILABLE',
    supportsDelivery: false,
    supportsPickup: false,
    deliveryFee: '',
    pickupLocation: '',
    contactInfo: '',
    notes: ''
  })
  const [photos, setPhotos] = useState<File[]>([])
  const [existingPhotos, setExistingPhotos] = useState<Array<{id: string, url: string, caption?: string}>>([])

  const listingId = params.id as string

  useEffect(() => {
    if (listingId) {
      fetchListing()
    }
  }, [listingId])

  const fetchListing = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/supplier/listings/${listingId}`)
      
      if (!response.ok) {
        if (response.status === 404) {
          setError('Listing not found')
        } else {
          setError('Failed to load listing')
        }
        return
      }

      const data = await response.json()
      const listing = data.listing
      setListing(listing)
      
             // Populate form with existing data
       setFormData({
         grade: listing.grade || '',
         pricePerKg: listing.pricePerKg ? (listing.pricePerKg / 100).toString() : '', // Convert from centavos
         minOrderKg: listing.minOrderKg?.toString() || '',
         availableKg: listing.availableKg?.toString() || '',
         harvestAt: listing.harvestAt ? new Date(listing.harvestAt).toISOString().slice(0, 16) : '',
         freshnessHours: listing.freshnessHours?.toString() || '',
         status: listing.status || 'AVAILABLE',
         supportsDelivery: listing.supportsDelivery || false,
         supportsPickup: listing.supportsPickup || false,
         deliveryFee: listing.deliveryFee ? (listing.deliveryFee / 100).toString() : '', // Convert from centavos
         pickupLocation: listing.pickupLocation || '',
         contactInfo: listing.contactInfo || '',
         notes: listing.notes || ''
       })
       
       // Set existing photos
       if (listing.photos) {
         setExistingPhotos(listing.photos)
       }
    } catch (error) {
      console.error('Error fetching listing:', error)
      setError('Failed to load listing')
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length + photos.length + existingPhotos.length > 5) {
      toast.error('Maximum 5 photos allowed')
      return
    }
    setPhotos(prev => [...prev, ...files])
  }

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index))
  }

  const removeExistingPhoto = (photoId: string) => {
    setExistingPhotos(prev => prev.filter(photo => photo.id !== photoId))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!listing) return

    try {
      setIsSaving(true)
      
      // Create FormData for file uploads
      const submitData = new FormData()
      submitData.append('grade', formData.grade)
      submitData.append('pricePerKg', (parseFloat(formData.pricePerKg) || 0).toString())
      submitData.append('minOrderKg', (parseFloat(formData.minOrderKg) || 0).toString())
      submitData.append('availableKg', (parseFloat(formData.availableKg) || 0).toString())
      submitData.append('harvestAt', formData.harvestAt)
      submitData.append('freshnessHours', (parseInt(formData.freshnessHours) || 24).toString())
      submitData.append('status', formData.status)
      submitData.append('supportsDelivery', formData.supportsDelivery.toString())
      submitData.append('supportsPickup', formData.supportsPickup.toString())
      submitData.append('deliveryFee', (formData.deliveryFee ? parseFloat(formData.deliveryFee) : 0).toString())
      submitData.append('pickupLocation', formData.pickupLocation)
      submitData.append('contactInfo', formData.contactInfo)
      submitData.append('notes', formData.notes)
      
      // Append new photos
      photos.forEach((photo) => {
        submitData.append('photos', photo)
      })
      
      // Append existing photo IDs to keep
      existingPhotos.forEach((photo) => {
        submitData.append('existingPhotos', photo.id)
      })

      const response = await fetch(`/api/supplier/listings/${listingId}`, {
        method: 'PUT',
        body: submitData
      })

      if (response.ok) {
        toast.success('Listing updated successfully!')
        router.push(`/supplier/listings/${listingId}`)
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to update listing')
      }
    } catch (error) {
      console.error('Error updating listing:', error)
      toast.error('Failed to update listing')
    } finally {
      setIsSaving(false)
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

  if (isLoading) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-4 text-gray-600">Loading listing...</p>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (error || !listing) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                <div className="text-center py-12">
                  <div className="text-red-500">
                    <Package className="h-12 w-12 mx-auto mb-4 text-red-300" />
                    <p className="text-lg font-medium">Error loading listing</p>
                    <p className="text-sm text-gray-600">{error || 'Listing not found'}</p>
                    <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Go Back
                    </Button>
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
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Edit Listing</h1>
              <p className="text-gray-600 mt-2">
                Update your {listing.species.name} listing
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="outline">{listing.species.name}</Badge>
            {getStatusBadge(listing.status)}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="h-5 w-5 mr-2" />
                Basic Information
              </CardTitle>
              <CardDescription>
                Update the core details of your listing
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Grade
                  </label>
                  <Input
                    value={formData.grade}
                    onChange={(e) => handleInputChange('grade', e.target.value)}
                    placeholder="e.g., A, B, Premium"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Price per kg (₱)
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.pricePerKg}
                    onChange={(e) => handleInputChange('pricePerKg', e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Minimum Order (kg)
                  </label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    value={formData.minOrderKg}
                    onChange={(e) => handleInputChange('minOrderKg', e.target.value)}
                    placeholder="0.0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Available Stock (kg)
                  </label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    value={formData.availableKg}
                    onChange={(e) => handleInputChange('availableKg', e.target.value)}
                    placeholder="0.0"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Freshness & Timing */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="h-5 w-5 mr-2" />
                Freshness & Timing
              </CardTitle>
              <CardDescription>
                Set when the fish was harvested and how long it stays fresh
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Harvest Date & Time
                  </label>
                  <Input
                    type="datetime-local"
                    value={formData.harvestAt}
                    onChange={(e) => handleInputChange('harvestAt', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Freshness Duration (hours)
                  </label>
                  <Input
                    type="number"
                    min="1"
                    max="168"
                    value={formData.freshnessHours}
                    onChange={(e) => handleInputChange('freshnessHours', e.target.value)}
                    placeholder="24"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Delivery & Pickup */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Truck className="h-5 w-5 mr-2" />
                Delivery & Pickup Options
              </CardTitle>
              <CardDescription>
                Configure how customers can receive their orders
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="supportsDelivery"
                    checked={formData.supportsDelivery}
                    onChange={(e) => handleInputChange('supportsDelivery', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="supportsDelivery" className="text-sm font-medium text-gray-700">
                    Supports Delivery
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="supportsPickup"
                    checked={formData.supportsPickup}
                    onChange={(e) => handleInputChange('supportsPickup', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="supportsPickup" className="text-sm font-medium text-gray-700">
                    Supports Pickup
                  </label>
                </div>
              </div>
              
              {formData.supportsDelivery && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Delivery Fee (₱)
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.deliveryFee}
                    onChange={(e) => handleInputChange('deliveryFee', e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              )}
              
              {formData.supportsPickup && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Pickup Location
                  </label>
                  <Input
                    value={formData.pickupLocation}
                    onChange={(e) => handleInputChange('pickupLocation', e.target.value)}
                    placeholder="e.g., Main Market, Port Area"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Status & Contact */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="h-5 w-5 mr-2" />
                Status & Contact
              </CardTitle>
              <CardDescription>
                Set listing status and contact information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AVAILABLE">Available</SelectItem>
                      <SelectItem value="LOW_STOCK">Low Stock</SelectItem>
                      <SelectItem value="SOLD_OUT">Sold Out</SelectItem>
                      <SelectItem value="EXPIRED">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contact Information
                  </label>
                  <Input
                    value={formData.contactInfo}
                    onChange={(e) => handleInputChange('contactInfo', e.target.value)}
                    placeholder="Phone, email, or preferred contact method"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Additional Notes
              </CardTitle>
              <CardDescription>
                Add any special information about your fish
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="Describe the quality, special features, or any other important details about your fish..."
                rows={4}
              />
            </CardContent>
          </Card>

          {/* Photo Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Upload className="h-5 w-5 mr-2" />
                Photos
              </CardTitle>
              <CardDescription>
                Manage your listing photos (Max 5 total)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Existing Photos */}
              {existingPhotos.length > 0 && (
                <div>
                  <h4 className="font-medium text-sm text-gray-700 mb-3">Current Photos</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {existingPhotos.map((photo) => (
                      <div key={photo.id} className="relative">
                        <img
                          src={photo.url}
                          alt={photo.caption || 'Listing photo'}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => removeExistingPhoto(photo.id)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* New Photo Upload */}
              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-3">Add New Photos</h4>
                <div className="space-y-4">
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 mb-2 text-gray-500" />
                        <p className="mb-2 text-sm text-gray-500">
                          <span className="font-semibold">Click to upload</span> or drag and drop
                        </p>
                        <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                      </div>
                      <input
                        type="file"
                        className="hidden"
                        multiple
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        disabled={photos.length + existingPhotos.length >= 5}
                      />
                    </label>
                  </div>

                  {/* New Photo Preview */}
                  {photos.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {photos.map((photo, index) => (
                        <div key={index} className="relative">
                          <img
                            src={URL.createObjectURL(photo)}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-24 object-cover rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => removePhoto(index)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                          >
                            <X className="w-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isSaving}
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              type="submit"
              variant="default"
              disabled={isSaving}
            >
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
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
