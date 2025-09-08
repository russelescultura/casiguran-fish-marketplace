'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MapPin, Phone, Clock, Star, Package, Navigation, Eye, ShoppingCart, Car, User } from 'lucide-react'
import toast from 'react-hot-toast'

// Import Leaflet CSS
import 'leaflet/dist/leaflet.css'

// Dynamically load Leaflet Routing Machine CSS
if (typeof window !== 'undefined') {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://unpkg.com/leaflet-routing-machine@3.2.12/dist/leaflet-routing-machine.css';
  if (!document.querySelector(`link[href="${link.href}"]`)) {
    document.head.appendChild(link);
  }
}

// Dynamically import Leaflet components to avoid SSR issues
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false }) as any
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false }) as any
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false }) as any
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false }) as any

// Map capture component that runs inside MapContainer
const MapCaptureComponent = ({ onMapReady }: { onMapReady: (map: any) => void }) => {
  const { useMap } = require('react-leaflet')
  const map = useMap()
  
  useEffect(() => {
    if (map) {
      console.log('Map captured via useMap hook:', map)
      onMapReady(map)
    }
  }, [map, onMapReady])
  
  return null
}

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

interface InteractiveMapProps {
  suppliers: Supplier[]
  buyerLocation?: {lat: number; lng: number} | null
}

export default function InteractiveMap({ suppliers, buyerLocation }: InteractiveMapProps) {
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null)
  const [mapKey, setMapKey] = useState(0)
  const [isMapLoaded, setIsMapLoaded] = useState(false)
  const [isRouteActive, setIsRouteActive] = useState(false)
  const [routeType, setRouteType] = useState<'driving' | 'walking'>('driving')
  const [routeDistances, setRouteDistances] = useState<{
    walking?: { distance: string; duration: string };
    driving?: { distance: string; duration: string };
    straight?: { distance: string };
  } | null>(null)
  const mapRef = useRef<any>(null)
  const routeLayerRef = useRef<any>(null)
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null)
  const activeSupplierRef = useRef<Supplier | null>(null);

  // DEBUG: Test calculation
  useEffect(() => {
    // Quick test: 629m = 0.629km 
    const testDistKm = 0.629;
    const walkingDuration = (testDistKm / 4.5) * 3600;
    const drivingDuration = (testDistKm / 25) * 3600;
    
    console.log(`TEST CALCULATION for ${testDistKm}km:`);
    console.log(`- Walking at 4.5km/h = ${walkingDuration.toFixed(0)}s = ${Math.floor(walkingDuration/60)}m ${Math.round(walkingDuration%60)}s`);
    console.log(`- Driving at 25km/h = ${drivingDuration.toFixed(0)}s = ${Math.floor(drivingDuration/60)}m ${Math.round(drivingDuration%60)}s`);
  }, []);

  // Capture map instance after components load
  const captureMapInstance = useCallback(() => {
    console.log('Attempting to capture map instance...')
    
    const containers = document.querySelectorAll('.leaflet-container')
    if (containers.length > 0) {
      const container = containers[0] as any
      console.log('Found leaflet container:', container)
      
      // Try multiple ways to get the map instance
      let mapInstance = null
      
      // Method 1: Check if map is directly attached to container
      if (container._map) {
        mapInstance = container._map
        console.log('Found map via container._map')
      }
      
      // Method 2: Check leaflet ID registry
      if (!mapInstance && container._leaflet_id) {
        try {
          // Import leaflet dynamically to access registry
          import('leaflet').then((L) => {
            const registry = (L as any)._leafletRegistry || {}
            if (registry[container._leaflet_id]) {
              mapInstance = registry[container._leaflet_id]
              console.log('Found map via Leaflet registry')
            }
          })
        } catch (e) {
          console.log('Leaflet registry access failed:', e)
        }
      }
      
      // Method 3: Search container properties for map-like object
      if (!mapInstance) {
        for (const prop in container) {
          const obj = container[prop]
          if (obj && typeof obj === 'object' && typeof obj.setView === 'function') {
            mapInstance = obj
            console.log('Found map via property search:', prop)
            break
          }
        }
      }
      
      if (mapInstance) {
        console.log('Map instance captured successfully:', mapInstance)
        mapRef.current = mapInstance
        setIsMapLoaded(true)
        ;(window as any).debugMap = mapInstance
        return true
      }
    }
    
    console.log('Map instance not found, will retry...')
    return false
  }, [])

  // Force map re-render when component mounts and capture instance
  useEffect(() => {
    setMapKey(prev => prev + 1)
    
    // Try to capture map instance with retries
    let retryCount = 0
    const maxRetries = 15
    const retryInterval = 500
    
    const tryCapture = () => {
      const success = captureMapInstance()
      if (!success && retryCount < maxRetries) {
        retryCount++
        console.log(`Map capture retry ${retryCount}/${maxRetries}`)
        setTimeout(tryCapture, retryInterval)
      } else if (!success) {
        console.log('Failed to capture map instance after all retries, but map should still be usable')
        // Force loading state to false anyway so user can see the map
        setIsMapLoaded(true)
      }
    }
    
    // Start trying to capture after a short delay to ensure DOM is ready
    const initialDelay = setTimeout(tryCapture, 2000)
    
    // Use buyer location from profile if available, otherwise try browser geolocation
    if (buyerLocation && buyerLocation.lat && buyerLocation.lng) {
      console.log('Using buyer profile location:', buyerLocation);
      setUserLocation({
        lat: buyerLocation.lat,
        lng: buyerLocation.lng
      });
    } else if (typeof window !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          console.log('Using browser geolocation:', { lat: position.coords.latitude, lng: position.coords.longitude });
        },
        () => {
          // Silently fail - user can still use map without location
          toast.error('No location available. Update your profile or enable location access for directions.')
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
    
    return () => clearTimeout(initialDelay)
  }, [buyerLocation])





  const clearRoute = useCallback(() => {
    // Clear Leaflet route if it exists
    if (mapRef.current && routeLayerRef.current) {
        mapRef.current.removeLayer(routeLayerRef.current);
        routeLayerRef.current = null;
        console.log('Route cleared.');
    }
    
    // Reset route active state, clear distance data, and active supplier reference
    setIsRouteActive(false);
    setRouteDistances(null);
    activeSupplierRef.current = null;
  }, []);

  // Helper function to calculate straight-line distance
  const calculateStraightDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };
  


  // Helper function to format distance
  const formatDistance = (distanceKm: number): string => {
    if (distanceKm < 1) {
      return `${Math.round(distanceKm * 1000)}m`;
    }
    return `${distanceKm.toFixed(1)}km`;
  };

  // Helper function to format duration with better accuracy
  const formatDuration = (durationSeconds: number): string => {
    if (!durationSeconds || durationSeconds <= 0) {
      return '0m';
    }
    
    const hours = Math.floor(durationSeconds / 3600);
    const minutes = Math.floor((durationSeconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m`;
    } else {
      // Show seconds for very short durations
      return `${Math.ceil(durationSeconds)}s`;
    }
  };

  // Helper function to estimate duration if not provided by API
  const estimateDuration = (distanceKm: number, isWalking: boolean): number => {
    let duration;
    if (isWalking) {
      // Average walking speed: 4.5 km/h (realistic walking pace)
      duration = (distanceKm / 4.5) * 3600;
    } else {
      // Average driving speed in city: 25 km/h (considering traffic, stops, lights)
      duration = (distanceKm / 25) * 3600;
    }
    
    // Sanity checks for unrealistic durations
    if (isWalking && distanceKm < 1 && duration > 3600) {
      console.error(`WALKING DURATION ERROR: ${distanceKm}km walking calculated as ${duration}s (${formatDuration(duration)}) - this is wrong!`);
      duration = (distanceKm / 4.5) * 3600;
      console.log(`Recalculated walking: ${distanceKm}km ÷ 4.5km/h × 3600s/h = ${duration}s`);
    }
    
    if (!isWalking && distanceKm < 1 && duration > 1800) {
      console.error(`DRIVING DURATION ERROR: ${distanceKm}km driving calculated as ${duration}s (${formatDuration(duration)}) - this is wrong!`);
      duration = (distanceKm / 25) * 3600;
      console.log(`Recalculated driving: ${distanceKm}km ÷ 25km/h × 3600s/h = ${duration}s`);
    }
    
    console.log(`Estimated duration for ${distanceKm.toFixed(3)}km ${isWalking ? 'walking' : 'driving'}: ${duration.toFixed(0)}s (${formatDuration(duration)})`);
    return duration;
  };

  // Helper function to parse duration from different API responses
  const parseDuration = (route: any, service: string, isWalking: boolean): number => {
    let duration = 0;
    
    console.log(`Parsing duration from ${service}:`, route);
    
    if (service === 'OSRM') {
      // OSRM returns duration in seconds
      duration = route.duration || 0;
      console.log(`OSRM duration: ${duration} seconds`);
    } else if (service === 'GraphHopper') {
      // GraphHopper returns time in milliseconds, but let's check the actual value
      const rawTime = route.time || 0;
      console.log(`GraphHopper raw time: ${rawTime}`);
      
      // Check if it's in milliseconds (very large number) or seconds
      if (rawTime > 3600) {
        // Likely milliseconds, convert to seconds
        duration = rawTime / 1000;
        console.log(`Converted from milliseconds: ${duration} seconds`);
      } else {
        // Likely already in seconds
        duration = rawTime;
        console.log(`Using as seconds: ${duration} seconds`);
      }
    }
    
    // If duration is unrealistic (more than 24 hours or 0), use estimation
    if (!duration || duration > 86400) {
      const distanceKm = route.distance / 1000;
      duration = estimateDuration(distanceKm, isWalking);
      console.log(`Using estimated duration (API gave ${duration > 86400 ? 'unrealistic' : 'no'} value): ${duration}s`);
    }
    
    return duration;
  };

  // Fetch routing distances with improved accuracy
  const fetchRouteDistances = async (userLat: number, userLng: number, supplierLat: number, supplierLng: number) => {
    const straightDistance = calculateStraightDistance(userLat, userLng, supplierLat, supplierLng);
    
    const distances: any = {
      straight: { distance: formatDistance(straightDistance) }
    };

    // Try multiple routing services for more accurate distance calculations
    const routingServices = [
      {
        name: 'OSRM',
        getDrivingUrl: () => `https://router.project-osrm.org/route/v1/driving/${userLng},${userLat};${supplierLng},${supplierLat}?overview=false&steps=true`,
        getWalkingUrl: () => `https://router.project-osrm.org/route/v1/foot/${userLng},${userLat};${supplierLng},${supplierLat}?overview=false&steps=true`,
        parseResponse: (data: any) => data.routes?.[0]
      },
      {
        name: 'GraphHopper',
        getDrivingUrl: () => `https://graphhopper.com/api/1/route?point=${userLat},${userLng}&point=${supplierLat},${supplierLng}&vehicle=car&locale=en&calc_points=false&debug=false&elevation=false&type=json`,
        getWalkingUrl: () => `https://graphhopper.com/api/1/route?point=${userLat},${userLng}&point=${supplierLat},${supplierLng}&vehicle=foot&locale=en&calc_points=false&debug=false&elevation=false&type=json`,
        parseResponse: (data: any) => data.paths?.[0]
      }
    ];

    // Try to get driving route distance
    for (const service of routingServices) {
      try {
        console.log(`Fetching driving distance from ${service.name}...`);
        const response = await fetch(service.getDrivingUrl());
        if (response.ok) {
          const data = await response.json();
          const route = service.parseResponse(data);
          
          if (route && route.distance) {
            const distanceKm = route.distance / 1000;
            const duration = parseDuration(route, service.name, false);
            
            distances.driving = {
              distance: formatDistance(distanceKm),
              duration: formatDuration(duration)
            };
            console.log(`Driving route from ${service.name}:`, {
              distance: distanceKm + 'km',
              duration: duration + 's',
              formatted: distances.driving
            });
            break;
          }
        }
      } catch (error) {
        console.log(`Failed to fetch driving route from ${service.name}:`, error);
      }
    }

    // Try to get walking route distance
    for (const service of routingServices) {
      try {
        console.log(`Fetching walking distance from ${service.name}...`);
        const response = await fetch(service.getWalkingUrl());
        if (response.ok) {
          const data = await response.json();
          const route = service.parseResponse(data);
          
          if (route && route.distance) {
            const distanceKm = route.distance / 1000;
            const duration = parseDuration(route, service.name, true);
            
            distances.walking = {
              distance: formatDistance(distanceKm),
              duration: formatDuration(duration)
            };
            console.log(`Walking route from ${service.name}:`, {
              distance: distanceKm + 'km',
              duration: duration + 's',
              formatted: distances.walking
            });
            break;
          }
        }
      } catch (error) {
        console.log(`Failed to fetch walking route from ${service.name}:`, error);
      }
    }

    // Ensure we have different durations for walking vs driving as final fallback
    if (distances.walking && distances.driving) {
      // If durations are the same, recalculate them properly
      if (distances.walking.duration === distances.driving.duration) {
        console.log('Same durations detected, using fallback calculations...');
        
        // Extract distance from formatted string (e.g., "1.2km" -> 1.2 or "629m" -> 0.629)
        const walkDistanceMatch = distances.walking.distance.match(/(\d+\.?\d*)([km])/);
        const driveDistanceMatch = distances.driving.distance.match(/(\d+\.?\d*)([km])/);
        
        if (walkDistanceMatch && driveDistanceMatch) {
          let walkDistKm = parseFloat(walkDistanceMatch[1]);
          let driveDistKm = parseFloat(driveDistanceMatch[1]);
          
          // Convert meters to kilometers if needed
          if (walkDistanceMatch[2] === 'm') {
            walkDistKm = walkDistKm / 1000;
          }
          if (driveDistanceMatch[2] === 'm') {
            driveDistKm = driveDistKm / 1000;
          }
          
          console.log(`Fallback recalculation - Walk: ${walkDistKm}km, Drive: ${driveDistKm}km`);
          
          // Recalculate with realistic speeds
          distances.walking.duration = formatDuration(estimateDuration(walkDistKm, true));
          distances.driving.duration = formatDuration(estimateDuration(driveDistKm, false));
          
          console.log('Updated durations:', {
            walking: distances.walking.duration,
            driving: distances.driving.duration
          });
        }
      }
    }

    return distances;
  };

  useEffect(() => {
    if (!isMapLoaded) return; // Wait for map to be ready

    const container = document.querySelector('.leaflet-container');
    let isDragging = false;
    let dragStartTime = 0;
    let dragStartPosition = { x: 0, y: 0 };

          const handleMouseDown = (e: Event) => {
          const mouseEvent = e as MouseEvent;
          isDragging = false;
          dragStartTime = Date.now();
          dragStartPosition = { x: mouseEvent.clientX, y: mouseEvent.clientY };
      };

      const handleMouseMove = (e: Event) => {
          const mouseEvent = e as MouseEvent;
          if (dragStartTime > 0) {
              const timeDiff = Date.now() - dragStartTime;
              const distance = Math.sqrt(
                  Math.pow(mouseEvent.clientX - dragStartPosition.x, 2) + 
                  Math.pow(mouseEvent.clientY - dragStartPosition.y, 2)
              );
            
            // Consider it dragging if moved more than 5 pixels or held for more than 100ms
            if (distance > 5 || timeDiff > 100) {
                isDragging = true;
            }
        }
    };

    const handleMouseUp = () => {
        // Reset drag tracking after a short delay to ensure click event sees the correct state
        setTimeout(() => {
            isDragging = false;
            dragStartTime = 0;
        }, 10);
    };

    const handleClick = (e: Event) => {
        // Only clear route if it's a true click (not a drag operation)
        if (!isDragging && routeLayerRef.current) {
            const target = e.target as HTMLElement;
            // Ignore clicks on markers, popups, and controls
            if (target.closest('.leaflet-marker-icon, .leaflet-popup, .leaflet-control-container')) {
                return;
            }
            clearRoute();
        }
    };

    if (container) {
        container.addEventListener('mousedown', handleMouseDown as EventListener);
        container.addEventListener('mousemove', handleMouseMove as EventListener);
        container.addEventListener('mouseup', handleMouseUp as EventListener);
        container.addEventListener('click', handleClick as EventListener);
    }

    return () => {
        if (container) {
            container.removeEventListener('mousedown', handleMouseDown as EventListener);
            container.removeEventListener('mousemove', handleMouseMove as EventListener);
            container.removeEventListener('mouseup', handleMouseUp as EventListener);
            container.removeEventListener('click', handleClick as EventListener);
        }
    };
  }, [isMapLoaded, clearRoute]);

  const handleSupplierClick = (supplier: Supplier) => {
    // Don't show supplier details when route is active - user should clear route first
    if (isRouteActive) {
      return;
    }
    setSelectedSupplier(supplier)
  }

  const handleContactSupplier = (supplierId: string, listingId: string) => {
    // Navigate to messages with supplier and listing context
    window.location.href = `/messages?supplier=${supplierId}&listing=${listingId}`
  }

  const handleViewListings = (supplierId: string) => {
    // Navigate to supplier's listings
    window.location.href = `/supplier/listings?supplier=${supplierId}`
  }

  const handleGetDirections = async (supplier: Supplier) => {
    // Close all popups and modals immediately when showing route
    if (mapRef.current) {
      mapRef.current.closePopup();
    }
    
    // Close any open leaflet popups manually
    const popups = document.querySelectorAll('.leaflet-popup');
    popups.forEach(popup => {
      const closeBtn = popup.querySelector('.leaflet-popup-close-button') as HTMLElement;
      if (closeBtn) closeBtn.click();
    });
    
    // Store the active supplier for route type switching
    activeSupplierRef.current = supplier;
    
    // Hide the supplier details modal/sidebar immediately and mark route as active
    setSelectedSupplier(null);
    setIsRouteActive(true);

    const { lat, lng, id: supplierId } = supplier

    if (!userLocation) {
      toast.error('Enable location access to get directions')
      return
    }

    // Fetch distance information
    try {
      const distances = await fetchRouteDistances(userLocation.lat, userLocation.lng, lat, lng);
      setRouteDistances(distances);
    } catch (error) {
      console.log('Failed to fetch route distances:', error);
    }

    // Comprehensive map instance detection
    let map = mapRef.current
    console.log('Initial map from ref:', map)
    
    // Try multiple methods to get the map instance
    if (!map) {
      console.log('Map not found in ref, trying alternative methods...')
      
      // Method 1: Check global debug map
      if ((window as any).debugMap) {
      map = (window as any).debugMap
        console.log('Found map via window.debugMap')
      }
      
      // Method 2: Search all leaflet containers
      if (!map) {
        const containers = document.querySelectorAll('.leaflet-container')
        console.log('Found leaflet containers:', containers.length)
        
        for (let i = 0; i < containers.length; i++) {
          const container = containers[i] as any
          console.log(`Container ${i}:`, container)
          
          // Try different ways to get map from container
          if (container._map) {
            map = container._map
            console.log('Found map via container._map')
            break
          }
          
          if (container.map) {
            map = container.map
            console.log('Found map via container.map')
            break
          }
          
          // Check if container has leaflet ID
          if (container._leaflet_id) {
            try {
              const L = require('leaflet')
              // Try to get map from Leaflet's internal registry
              const allMaps = Object.values((L as any)._layers || {})
              for (const mapInstance of allMaps) {
                if (mapInstance && typeof (mapInstance as any).setView === 'function') {
                  map = mapInstance
                  console.log('Found map via Leaflet registry')
                  break
                }
              }
            } catch (e) {
              console.log('Could not access Leaflet registry')
            }
          }
        }
      }
      
      // Method 3: Force capture map using a more aggressive approach
      if (!map) {
        console.log('Trying aggressive map capture...')
        try {
          // Wait a moment for map to be ready
          await new Promise(resolve => setTimeout(resolve, 500))
          
          const containers = document.querySelectorAll('.leaflet-container')
          if (containers.length > 0) {
            const container = containers[0] as any
            
            // Try to find map in any property of the container
            for (const prop in container) {
              const obj = container[prop]
              if (obj && typeof obj === 'object' && typeof obj.setView === 'function') {
                map = obj
                console.log('Found map via property search:', prop)
                break
              }
            }
          }
        } catch (e) {
          console.log('Aggressive capture failed:', e)
        }
      }
      
      // Store the found map for future use
      if (map) {
        mapRef.current = map
        ;(window as any).debugMap = map
        console.log('Map instance captured and stored')
      }
    }

    // Use multiple routing services for real road routing
    console.log('Fetching real road route with multiple fallbacks...')
    const loadingToast = toast.loading('Fetching real road route...')
    
    // Clear any existing route
    if (map && routeLayerRef.current) {
          map.removeLayer(routeLayerRef.current)
      routeLayerRef.current = null
    }
    
    if (!map) {
      console.warn('Map instance not found, but proceeding with routing data fetch...')
      // We can still fetch route data and try to display it later
        }
        
        const L = require('leaflet')
    const profile = routeType === 'walking' ? 'foot' : 'driving'
    
    // Try multiple routing services in order of preference
    const routingServices = [
      {
        name: 'OSRM',
        url: `https://router.project-osrm.org/route/v1/${profile === 'foot' ? 'foot' : 'driving'}/${userLocation.lng},${userLocation.lat};${lng},${lat}?geometries=geojson&overview=full`,
        parseResponse: (data: any) => data.routes?.[0]?.geometry
      },
      {
        name: 'GraphHopper',
        url: `https://graphhopper.com/api/1/route?point=${userLocation.lat},${userLocation.lng}&point=${lat},${lng}&vehicle=${profile === 'foot' ? 'foot' : 'car'}&locale=en&calc_points=true&debug=true&elevation=false&type=json`,
        parseResponse: (data: any) => {
          // Convert GraphHopper response to GeoJSON
          if (data.paths?.[0]?.points) {
            const coords = data.paths[0].points.coordinates || []
            return {
              type: 'LineString',
              coordinates: coords
            }
          }
          return null
        }
      },
      {
        name: 'OpenRouteService',
        url: `https://api.openrouteservice.org/v2/directions/${profile === 'foot' ? 'foot-walking' : 'driving-car'}?start=${userLocation.lng},${userLocation.lat}&end=${lng},${lat}`,
        parseResponse: (data: any) => data.features?.[0]?.geometry,
        headers: {
          'Authorization': '5b3ce3597851110001cf6248d8b6c5c9c8b84072b3e04d4db1e3b2e1'  // Free tier API key
        }
      }
    ]
    
    // Try each routing service
    for (const service of routingServices) {
      try {
        console.log(`Trying ${service.name} routing service...`)
        
        const fetchOptions: RequestInit = {
          method: 'GET',
          headers: service.headers || {}
        }
        
        const response = await fetch(service.url, fetchOptions)
        
        if (!response.ok) {
          console.log(`${service.name} returned ${response.status}, trying next service...`)
          continue
        }
        
        const data = await response.json()
        console.log(`${service.name} response:`, data)
        
        const routeGeometry = service.parseResponse(data)
        
        if (!routeGeometry) {
          console.log(`${service.name} did not return valid route geometry`)
          continue
        }
        
        // Successfully got route geometry, now ensure we can display it
        const displayRoute = async (retryCount = 0) => {
          const maxRetries = 5
          
          if (!map && retryCount < maxRetries) {
            console.log(`Attempting to find map for route display (attempt ${retryCount + 1}/${maxRetries})...`)
            
            // Wait a bit for the map to become available
            await new Promise(resolve => setTimeout(resolve, 200))
            
            // Try comprehensive map detection again
            const containers = document.querySelectorAll('.leaflet-container')
            console.log('Containers found:', containers.length)
            
            for (let i = 0; i < containers.length; i++) {
              const container = containers[i]
              const cont = container as any
              
              // Try different map access methods
              if (cont._map) {
                map = cont._map
                console.log('Found map via _map property')
                break
              }
              
              if (cont.map) {
                map = cont.map
                console.log('Found map via map property')
                break
              }
              
              // Try to access React-Leaflet context
              const reactLeafletContext = cont.__reactInternalInstance || cont._reactInternalFiber
              if (reactLeafletContext) {
                try {
                  // Navigate React fiber to find map context
                  let fiber = reactLeafletContext
                  while (fiber) {
                    if (fiber.memoizedProps && fiber.memoizedProps.map) {
                      map = fiber.memoizedProps.map
                      console.log('Found map via React fiber')
                      break
                    }
                    fiber = fiber.return || fiber.parent
                  }
                } catch (e) {
                  console.log('React fiber navigation failed')
                }
              }
              
              if (map) break
            }
            
            // Store the map reference if found
            if (map) {
              mapRef.current = map
              ;(window as any).debugMap = map
            } else if (retryCount < maxRetries - 1) {
              // Retry if we haven't found the map yet
              return displayRoute(retryCount + 1)
            }
          }
          
          if (map) {
            try {
              console.log('Displaying route on map...')
              
                            // Use the correct color based on current route type
              const routeColor = routeType === 'walking' ? '#10b981' : '#2563eb'
              console.log(`Setting route color for ${routeType}:`, routeColor)
              
              const routeLine = L.geoJSON(routeGeometry, {
                style: {
                  color: routeColor,
                  weight: 6,
                  opacity: 0.9,
                  lineCap: 'round',
                  lineJoin: 'round'
                }
              })
              
              // Create custom markers
              const startMarker = L.circleMarker([userLocation.lat, userLocation.lng], {
                radius: 8,
                fillColor: '#10b981',
                color: '#fff',
                weight: 2,
                fillOpacity: 1
              })
              
              const endMarker = L.circleMarker([lat, lng], {
                radius: 8,
                fillColor: '#ef4444',
                color: '#fff',
                weight: 2,
                fillOpacity: 1
              })
              
              // Add everything to the map
              const routeGroup = L.layerGroup([routeLine, startMarker, endMarker])
              routeGroup.addTo(map)
              routeLayerRef.current = routeGroup
              
              // Fit the map to show the entire route
              const bounds = routeLine.getBounds()
              map.fitBounds(bounds, {
          padding: [50, 50],
                maxZoom: 15
              })
              
              toast.dismiss(loadingToast)
              toast.success(`Real ${routeType === 'walking' ? 'walking' : 'driving'} route displayed via ${service.name}!`)
              
              console.log(`Successfully displayed route using ${service.name}`)
              return true
              
            } catch (mapError) {
              console.error('Error adding route to map:', mapError)
              toast.dismiss(loadingToast)
              toast.error('Error displaying route on map. Please refresh and try again.')
              return false
            }
          } else {
            console.log('Map still not available after all retries')
            toast.dismiss(loadingToast)
            toast.error('Map not ready. Please wait a moment and try again.')
            return false
          }
        }
        
        // Try to display the route
        const success = await displayRoute()
        if (success) return
        
      } catch (error) {
        console.error(`${service.name} routing failed:`, error)
        continue
      }
    }
    
    // If all routing services failed, try Leaflet Routing Machine as final fallback
    try {
      console.log('All routing APIs failed, trying Leaflet Routing Machine...')
      
      // Load Leaflet Routing Machine if not already loaded
      if (!(L as any).Routing) {
        const script = document.createElement('script')
        script.src = 'https://unpkg.com/leaflet-routing-machine@3.2.12/dist/leaflet-routing-machine.js'
        
        await new Promise((resolve, reject) => {
          script.onload = resolve
          script.onerror = reject
          document.head.appendChild(script)
        })
      }
      
                const routingControl = (L as any).Routing.control({
                  waypoints: [
                    L.latLng(userLocation.lat, userLocation.lng),
                    L.latLng(lat, lng)
                  ],
                  routeWhileDragging: false,
                  showAlternatives: false,
                  fitSelectedRoutes: true,
        addWaypoints: false,
        show: false,
        createMarker: function(i: number, waypoint: any) {
          if (i === 0) {
            return L.circleMarker(waypoint.latLng, { 
              radius: 8, fillColor: '#10b981', color: '#fff', weight: 2, fillOpacity: 1 
            })
          } else {
            return L.circleMarker(waypoint.latLng, { 
              radius: 8, fillColor: '#ef4444', color: '#fff', weight: 2, fillOpacity: 1 
            })
          }
        },
                  lineOptions: {
                    styles: [{
            color: routeType === 'walking' ? '#10b981' : '#2563eb',
                      opacity: 0.8,
            weight: 6
          }]
        }
      })
      
      routingControl.addTo(map)
      routeLayerRef.current = routingControl
      
      // Hide the routing instructions panel
      setTimeout(() => {
        const container = document.querySelector('.leaflet-routing-container')
        if (container) {
          (container as HTMLElement).style.display = 'none'
        }
      }, 100)
      
      toast.dismiss(loadingToast)
      toast.success(`Route found via Leaflet Routing Machine!`)
      
    } catch (leafletError) {
      console.error('All routing methods failed:', leafletError)
          toast.dismiss(loadingToast)
      toast.error('All routing services are currently unavailable. Please try again later.')
    }

    // No fallback - real routing only!
  }

  const handleViewListing = (listingId: string) => {
    window.location.href = `/supplier/listings/${listingId}`
  }

  const handlePlaceOrder = (listingId: string) => {
    window.location.href = `/orders/new?listing=${listingId}`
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

  // Custom marker icon (fixes the default marker issue)
  const createCustomIcon = (color: string = '#0ea5e9', customClassName: string = '') => {
    const L = require('leaflet')
    return L.icon({
      iconUrl: `data:image/svg+xml;base64,${btoa(`
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="${color}"/>
        </svg>
      `)}`,
      iconSize: [24, 24],
      iconAnchor: [12, 24],
      popupAnchor: [0, -24],
      className: customClassName
    })
  }

  // Calculate map center based on suppliers
  const getMapCenter = (): [number, number] => {
    if (suppliers.length === 0) {
      return [12.8797, 124.0084]
    }
    
    const totalLat = suppliers.reduce((sum, supplier) => sum + supplier.lat, 0)
    const totalLng = suppliers.reduce((sum, supplier) => sum + supplier.lng, 0)
    
    return [totalLat / suppliers.length, totalLng / suppliers.length]
  }

  return (
    <div className="space-y-6">
      {/* Map Container */}
      <Card className="h-[600px] overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center">
            <MapPin className="h-5 w-5 mr-2" />
            Interactive Map
          </CardTitle>
          <CardDescription>
            Map showing {suppliers.length} fish suppliers in Casiguran, Sorsogon
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 h-full">
          <div className="h-full w-full relative">
                          {typeof window !== 'undefined' && (
              <MapContainer
                key={mapKey}
                center={getMapCenter()}
                zoom={suppliers.length > 0 ? 13 : 12}
                className="h-full w-full"
                style={{ height: '100%', width: '100%' }}
                zoomControl={false}
                whenReady={() => {
                  console.log('Map ready event fired');
                  // The map instance will be captured by our existing logic
                  setTimeout(() => {
                    captureMapInstance();
                  }, 100);
                }}
              >
                <MapCaptureComponent 
                  onMapReady={(map) => {
                    console.log('Map ready via useMap hook')
                    mapRef.current = map
                    ;(window as any).debugMap = map
                    setIsMapLoaded(true)
                  }}
                />
                
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                
                  
                  {userLocation && (
                    <Marker
                      position={[userLocation.lat, userLocation.lng]}
                      icon={createCustomIcon('#ef4444', 'user-location-marker')}
                    >
                      <Popup>
                        <div className="p-2">
                          <p className="text-sm font-medium">Your Location</p>
                          <p className="text-xs text-gray-500">
                            {buyerLocation ? 'From your profile' : 'From browser geolocation'}
                          </p>
                          <p className="text-xs font-mono mt-1">
                            {userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  )}
                
                {suppliers.map((supplier) => (
                  <Marker
                    key={supplier.id}
                    position={[supplier.lat, supplier.lng]}
                    icon={createCustomIcon(supplier.verified ? '#10b981' : '#0ea5e9', `supplier-marker supplier-marker-${supplier.id}`)}
                    eventHandlers={{
                      click: () => handleSupplierClick(supplier)
                    }}
                  >
                    <Popup>
                      <div className="p-3 min-w-[280px]">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="font-semibold text-sm text-gray-900">{supplier.businessName}</h3>
                            <p className="text-xs text-gray-600">{supplier.city}, {supplier.province}</p>
                          </div>
                          <div className="flex items-center bg-yellow-100 px-2 py-1 rounded-full">
                            <Star className="h-3 w-3 text-yellow-500 mr-1" />
                            <span className="text-xs font-medium text-yellow-800">{supplier.avgRating.toFixed(1)}</span>
                          </div>
                        </div>
                        
                        <div className="space-y-2 mb-4">
                          <p className="text-xs text-gray-600 flex items-center">
                            <MapPin className="h-3 w-3 mr-2 text-gray-400" />
                            {supplier.address}
                          </p>
                          <p className="text-xs text-gray-600 flex items-center">
                            <Package className="h-3 w-3 mr-2 text-blue-400" />
                            {supplier.activeListings} active listings
                          </p>
                          <p className="text-xs text-gray-600 flex items-center">
                            <Clock className="h-3 w-3 mr-2 text-green-400" />
                            {supplier.lastActive}
                          </p>
                          {supplier.verified && (
                            <p className="text-xs text-green-600 flex items-center">
                              <Star className="h-3 w-3 mr-2" />
                              ✓ Verified Supplier
                            </p>
                          )}
                          {/* Latest listing preview with image */}
                          {supplier.listings && supplier.listings.length > 0 && (
                            <div className="mt-2 p-2 bg-gray-50 rounded border">
                              {(() => {
                                const latest = [...supplier.listings].sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
                                const thumb = latest?.photos && latest.photos.length > 0 ? latest.photos[0].url : undefined
                                return (
                                  <div className="flex items-center gap-2">
                                    {thumb ? (
                                      <img src={thumb} alt={latest.title} className="w-12 h-12 object-cover rounded" />
                                    ) : (
                                      <div className="w-12 h-12 rounded bg-gray-200 flex items-center justify-center text-gray-400 text-xs">No img</div>
                                    )}
                                    <div className="flex-1">
                                      <p className="text-xs font-medium text-gray-900 truncate">{latest.title}</p>
                                      <p className="text-[11px] text-green-600">₱{latest.price.toLocaleString()}/kg</p>
                                    </div>
                                    <Button size="sm" className="h-7 px-2 text-xs" onClick={() => handleViewListing(latest.id)}>View</Button>
                                  </div>
                                )
                              })()}
                            </div>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-8 flex-1"
                            onClick={() => handleViewListings(supplier.id)}
                          >
                            <Package className="h-3 w-3 mr-1" />
                            View Listings
                          </Button>
                          <Button
                            size="sm"
                            variant="default"
                            className="text-xs h-8 flex-1"
                            onClick={(e) => { e.stopPropagation(); handleGetDirections(supplier); }}
                          >
                            <Navigation className="h-3 w-3 mr-1" />
                            Directions
                          </Button>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )}
            
            {/* Loading overlay */}
            {!isMapLoaded && (
              <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  <p className="text-sm text-gray-600">Loading map...</p>
                </div>
              </div>
            )}

            {/* No suppliers message */}
            {isMapLoaded && suppliers.length === 0 && (
              <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
                <div className="text-center">
                  <MapPin className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">No suppliers found</p>
                  <p className="text-xs text-gray-400">Try adjusting your search criteria</p>
                </div>
              </div>
            )}

            {/* Debug info for map readiness */}
            {process.env.NODE_ENV === 'development' && (
              <div className="absolute top-2 left-2 z-[1002] bg-black/80 text-white text-xs p-2 rounded max-w-xs">
                <div>Map Loaded: {isMapLoaded ? '✅' : '❌'}</div>
                <div>Map Ref: {mapRef.current ? '✅' : '❌'}</div>
                <div>Debug Map: {(window as any).debugMap ? '✅' : '❌'}</div>
                <div>Containers: {typeof document !== 'undefined' ? document.querySelectorAll('.leaflet-container').length : 0}</div>
                {routeDistances && (
                  <div className="mt-2 border-t border-gray-500 pt-2">
                    <div className="font-bold">Route Times:</div>
                    {routeDistances.driving && <div>🚗 Drive: {routeDistances.driving.duration}</div>}
                    {routeDistances.walking && <div>🚶 Walk: {routeDistances.walking.duration}</div>}
                  </div>
                )}
              </div>
            )}

            {/* Route Active Indicator with Distance Info (compact right-side card) */}
            {isRouteActive && (
              <div className="absolute top-4 right-4 z-[1001] w-72 max-w-[85vw]">
                <div className="bg-white/95 backdrop-blur-sm border border-blue-200 rounded-lg p-3 shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="h-2 w-2 bg-blue-500 rounded-full animate-pulse"></div>
                      <span className="text-sm font-medium text-blue-700">Route & Distance</span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={clearRoute}
                      className="text-xs h-7 border-blue-200 text-blue-700 hover:bg-blue-50"
                    >
                      Clear
                    </Button>
                  </div>

                  {/* Distance Information */}
                  {routeDistances && (
                    <div className="grid grid-cols-1 gap-2 text-xs">
                      {/* Route Type Toggle */}
                      <div className="flex rounded-md overflow-hidden border border-gray-200 mb-1">
                        <button 
                          className={`flex-1 flex items-center justify-center py-1.5 px-2 text-xs font-medium ${
                            routeType === 'driving' 
                              ? 'bg-blue-100 text-blue-700' 
                              : 'bg-white text-gray-600 hover:bg-gray-50'
                          }`}
                          onClick={() => {
                            if (routeType !== 'driving') {
                              console.log('Switching to driving route...');
                              setRouteType('driving');
                              // Clear current route first
                              if (mapRef.current && routeLayerRef.current) {
                                mapRef.current.removeLayer(routeLayerRef.current);
                                routeLayerRef.current = null;
                              }
                              // Fetch new driving route
                              if (activeSupplierRef.current) {
                                handleGetDirections(activeSupplierRef.current);
                              }
                            }
                          }}
                        >
                          <Car className="h-3 w-3 mr-1" />
                          Driving
                        </button>
                        <button 
                          className={`flex-1 flex items-center justify-center py-1.5 px-2 text-xs font-medium ${
                            routeType === 'walking' 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-white text-gray-600 hover:bg-gray-50'
                          }`}
                          onClick={() => {
                            if (routeType !== 'walking') {
                              console.log('Switching to walking route...');
                              setRouteType('walking');
                              // Clear current route first
                              if (mapRef.current && routeLayerRef.current) {
                                mapRef.current.removeLayer(routeLayerRef.current);
                                routeLayerRef.current = null;
                              }
                              // Fetch new walking route
                              if (activeSupplierRef.current) {
                                handleGetDirections(activeSupplierRef.current);
                              }
                            }
                          }}
                        >
                          <User className="h-3 w-3 mr-1" />
                          Walking
                        </button>
                      </div>

                      {/* Current Route Details */}
                      {routeType === 'driving' && routeDistances.driving && (
                        <div className="flex items-center justify-between bg-blue-50 rounded-md px-2 py-1.5">
                          <div className="flex items-center space-x-2">
                            <Car className="h-3.5 w-3.5 text-blue-600" />
                            <span className="font-medium text-blue-700">Driving Route</span>
                          </div>
                          <div className="text-right">
                            <div className="text-blue-700 font-medium">{routeDistances.driving.distance}</div>
                            <div className="text-blue-500 text-[10px]">{routeDistances.driving.duration}</div>
                          </div>
                        </div>
                      )}

                      {routeType === 'walking' && routeDistances.walking && (
                        <div className="flex items-center justify-between bg-green-50 rounded-md px-2 py-1.5">
                          <div className="flex items-center space-x-2">
                            <User className="h-3.5 w-3.5 text-green-600" />
                            <span className="font-medium text-green-700">Walking Route</span>
                          </div>
                          <div className="text-right">
                            <div className="text-green-700 font-medium">{routeDistances.walking.distance}</div>
                            <div className="text-green-600 text-[10px]">{routeDistances.walking.duration}</div>
                          </div>
                        </div>
                      )}

                      {/* Straight Line Distance (always show) */}
                      {routeDistances.straight && (
                        <div className="flex items-center justify-between bg-gray-50 rounded-md px-2 py-1.5">
                          <div className="flex items-center space-x-2">
                            <MapPin className="h-3.5 w-3.5 text-gray-500" />
                            <span className="font-medium text-gray-700">Direct Distance</span>
                          </div>
                          <div className="text-right">
                            <div className="text-gray-700 font-medium">{routeDistances.straight.distance}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Loading state */}
                  {!routeDistances && (
                    <div className="flex items-center space-x-2 text-xs text-gray-500">
                      <div className="animate-spin h-3 w-3 border border-gray-300 border-t-blue-500 rounded-full"></div>
                      <span>Calculating...</span>
                    </div>
                  )}

                  <div className="mt-1.5 text-[10px] text-gray-500">
                    Click empty map area to clear route
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Supplier Details Sidebar - Hidden when route is active */}
      {selectedSupplier && !isRouteActive && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>{selectedSupplier.businessName}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedSupplier(null)}
                className="h-6 w-6 p-0 hover:bg-gray-100"
              >
                ×
              </Button>
            </CardTitle>
            <CardDescription>
              {selectedSupplier.city}, {selectedSupplier.province}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Supplier Info */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Star className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm font-medium">{selectedSupplier.avgRating.toFixed(1)}</span>
                  <span className="text-xs text-gray-500">({selectedSupplier.totalReviews} reviews)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Package className="h-4 w-4 text-blue-500" />
                  <span className="text-sm text-gray-600">{selectedSupplier.activeListings} listings</span>
                </div>
              </div>

              {/* Verification Status */}
              {selectedSupplier.verified && (
                <div className="flex items-center space-x-2 text-green-600">
                  <Star className="h-4 w-4" />
                  <span className="text-sm font-medium">✓ Verified Supplier</span>
                </div>
              )}

              {/* Active Listings */}
              <div>
                <h4 className="font-medium text-sm mb-3">Available Fish</h4>
                <div className="space-y-3">
                  {selectedSupplier.listings.map((listing) => (
                    <div key={listing.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{listing.title}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          {getStatusBadge(listing.status)}
                          {getFreshnessBadge(listing.freshnessHours)}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-green-600">₱{listing.price.toLocaleString()}/kg</p>
                        <p className="text-xs text-gray-500">{listing.quantity}kg available</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  variant="default"
                  className="flex-1"
                  onClick={() => handleViewListings(selectedSupplier.id)}
                >
                  <Package className="h-4 w-4 mr-2" />
                  View All Listings
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleGetDirections(selectedSupplier)}
                >
                  <Navigation className="h-4 w-4 mr-2" />
                  Get Directions
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
