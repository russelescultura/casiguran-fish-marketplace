'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Fish, Upload, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'

interface Species {
  id: number
  name: string
  slug: string
  nameLocal?: string
}

interface ListingFormData {
  speciesId: string
  grade: string
  pricePerKg: number
  minOrderKg: number
  availableKg: number
  harvestAt: string
  freshnessHours: number
  supportsDelivery: boolean
  supportsPickup: boolean
  deliveryFee: number
  pickupLocation: string
  contactInfo: string
  notes: string
  photos: File[]
}

const grades = ['A', 'B', 'C']

export default function ListingForm() {
  const router = useRouter()
  const [species, setSpecies] = useState<Species[]>([])
  const [formData, setFormData] = useState<ListingFormData>({
    speciesId: '',
    grade: '',
    pricePerKg: 0,
    minOrderKg: 1,
    availableKg: 0,
    harvestAt: new Date().toISOString().slice(0, 16),
    freshnessHours: 24,
    supportsDelivery: false,
    supportsPickup: true,
    deliveryFee: 0,
    pickupLocation: '',
    contactInfo: '',
    notes: '',
    photos: []
  })
  const [isLoading, setIsLoading] = useState(false)

  // Fetch species data on component mount
  useEffect(() => {
    const fetchSpecies = async () => {
      try {
        const response = await fetch('/api/species')
        if (response.ok) {
          const data = await response.json()
          setSpecies(data.species)
        }
      } catch (error) {
        console.error('Error fetching species:', error)
        toast.error('Failed to load fish species')
      }
    }

    fetchSpecies()
  }, [])

  const handleInputChange = (field: keyof ListingFormData, value: string | number | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length + formData.photos.length > 5) {
      toast.error('Maximum 5 photos allowed')
      return
    }
    setFormData(prev => ({ ...prev, photos: [...prev.photos, ...files] }))
  }

  const removePhoto = (index: number) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index)
    }))
  }

  const validateForm = () => {
    if (!formData.speciesId || !formData.grade || !formData.pricePerKg || !formData.availableKg) {
      toast.error('Please fill in all required fields')
      return false
    }
    if (formData.pricePerKg <= 0 || formData.availableKg <= 0) {
      toast.error('Price and quantity must be greater than 0')
      return false
    }
    if (formData.minOrderKg <= 0) {
      toast.error('Minimum order quantity must be greater than 0')
      return false
    }
    if (formData.minOrderKg > formData.availableKg) {
      toast.error('Minimum order quantity cannot exceed available quantity')
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsLoading(true)

    try {
      // Create FormData for file uploads
      const submitData = new FormData()
      submitData.append('speciesId', formData.speciesId)
      submitData.append('grade', formData.grade)
      submitData.append('pricePerKg', formData.pricePerKg.toString())
      submitData.append('minOrderKg', formData.minOrderKg.toString())
      submitData.append('availableKg', formData.availableKg.toString())
      submitData.append('harvestAt', formData.harvestAt)
      submitData.append('freshnessHours', formData.freshnessHours.toString())
      submitData.append('supportsDelivery', formData.supportsDelivery.toString())
      submitData.append('supportsPickup', formData.supportsPickup.toString())
      submitData.append('deliveryFee', formData.deliveryFee.toString())
      submitData.append('pickupLocation', formData.pickupLocation)
      submitData.append('contactInfo', formData.contactInfo)
      submitData.append('notes', formData.notes)
      
      // Append photos
      formData.photos.forEach((photo) => {
        submitData.append('photos', photo)
      })

      const response = await fetch('/api/supplier/listings', {
        method: 'POST',
        body: submitData
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to create listing')
      }

      const result = await response.json()
      
      toast.success('Listing created successfully!')
      
      // Redirect to listings page
      router.push('/supplier/listings')
    } catch (error) {
      console.error('Error creating listing:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to create listing. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Fish className="h-5 w-5 mr-2" />
          Create New Listing
        </CardTitle>
        <CardDescription>
          Add a new fish listing to your inventory
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fish Species *
              </label>
              <Select value={formData.speciesId} onValueChange={(value) => handleInputChange('speciesId', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select fish species" />
                </SelectTrigger>
                <SelectContent>
                  {species.map((spec) => (
                    <SelectItem key={spec.id} value={spec.id.toString()}>
                      {spec.nameLocal || spec.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Grade *
              </label>
              <Select value={formData.grade} onValueChange={(value) => handleInputChange('grade', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select grade" />
                </SelectTrigger>
                <SelectContent>
                  {grades.map((grade) => (
                    <SelectItem key={grade} value={grade}>
                      Grade {grade}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Price per kg *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">₱</span>
                <Input
                  type="number"
                  value={formData.pricePerKg}
                  onChange={(e) => handleInputChange('pricePerKg', parseFloat(e.target.value) || 0)}
                  className="pl-8"
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Available Quantity (kg) *
              </label>
              <Input
                type="number"
                value={formData.availableKg}
                onChange={(e) => handleInputChange('availableKg', parseFloat(e.target.value) || 0)}
                placeholder="0"
                min="0"
                step="0.1"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Min Order (kg)
              </label>
              <Input
                type="number"
                value={formData.minOrderKg}
                onChange={(e) => handleInputChange('minOrderKg', parseFloat(e.target.value) || 1)}
                placeholder="1"
                min="0.1"
                step="0.1"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Harvest Time *
              </label>
              <Input
                type="datetime-local"
                value={formData.harvestAt}
                onChange={(e) => handleInputChange('harvestAt', e.target.value)}
                required
              />
          </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Freshness (hours)
              </label>
              <Input
                type="number"
                value={formData.freshnessHours}
                onChange={(e) => handleInputChange('freshnessHours', parseInt(e.target.value) || 24)}
                placeholder="24"
                min="1"
                max="168"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pickup Location
              </label>
              <Input
                value={formData.pickupLocation}
                onChange={(e) => handleInputChange('pickupLocation', e.target.value)}
                placeholder="Your pickup address"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contact Info
              </label>
              <Input
                value={formData.contactInfo}
                onChange={(e) => handleInputChange('contactInfo', e.target.value)}
                placeholder="Phone or additional contact info"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="supportsPickup"
                checked={formData.supportsPickup}
                onChange={(e) => handleInputChange('supportsPickup', e.target.checked)}
                className="rounded border-gray-300"
              />
              <label htmlFor="supportsPickup" className="text-sm font-medium text-gray-700">
                Supports Pickup
              </label>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="supportsDelivery"
                checked={formData.supportsDelivery}
                onChange={(e) => handleInputChange('supportsDelivery', e.target.checked)}
                className="rounded border-gray-300"
              />
              <label htmlFor="supportsDelivery" className="text-sm font-medium text-gray-700">
                Supports Delivery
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
                value={formData.deliveryFee}
                onChange={(e) => handleInputChange('deliveryFee', parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                min="0"
                step="0.01"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <Textarea
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              placeholder="Describe the quality, size, catch method, etc."
              rows={3}
            />
          </div>

          {/* Photo Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Photos (Max 5)
            </label>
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
                    disabled={formData.photos.length >= 5}
                  />
                </label>
              </div>

              {/* Photo Preview */}
              {formData.photos.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {formData.photos.map((photo, index) => (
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
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            variant="default"
            disabled={isLoading}
          >
            {isLoading ? 'Creating Listing...' : 'Create Listing'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

