'use client'

import React, { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useNotifications } from '@/components/providers/notification-provider'
import { 
  Fish, 
  MapPin, 
  Package, 
  MessageSquare, 
  User, 
  Settings, 
  LogOut,
  Menu,
  X,
  ChevronDown,
  Bell,
  Star
} from 'lucide-react'

interface UserProfile {
  profilePicture?: string
  name?: string
}

export default function Navigation() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isNotificationMenuOpen, setIsNotificationMenuOpen] = useState(false)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [isProfileLoading, setIsProfileLoading] = useState(true)
  const { notifications, unreadCount, markAsRead, removeNotification, refreshNotifications } = useNotifications()

  // Fetch user profile data including profile picture
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!session?.user) {
        setIsProfileLoading(false)
        return
      }

      try {
        setIsProfileLoading(true)
        let apiUrl = ''
        
        // Different API endpoints based on user role
        switch (session.user.role) {
          case 'BUYER':
            apiUrl = '/api/buyer/profile'
            break
          case 'SUPPLIER':
            apiUrl = '/api/supplier/profile'
            break
          case 'ADMIN':
            apiUrl = '/api/user/profile'
            break
          default:
            setIsProfileLoading(false)
            return
        }

        console.log('Fetching user profile from:', apiUrl)
        const response = await fetch(apiUrl)
        
        if (response.ok) {
          const data = await response.json()
          console.log('Profile data received:', data)
          
          // Extract profile data based on role
          let profileData = null
          if (session.user.role === 'BUYER' && data.buyer) {
            profileData = {
              profilePicture: data.buyer.profileImage || data.buyer.user?.image,
              name: data.buyer.user?.name || data.buyer.fullName || session.user.name
            }
          } else if (session.user.role === 'SUPPLIER' && data.supplier) {
            profileData = {
              profilePicture: data.supplier.profileImage || data.supplier.user?.image,
              name: data.supplier.businessName || session.user.name
            }
          } else if (data.user) {
            profileData = {
              profilePicture: data.user.image || data.user.profilePicture,
              name: data.user.name || session.user.name
            }
          }
          
          console.log('Setting profile data:', profileData)
          console.log('Profile picture URL:', profileData?.profilePicture)
          setUserProfile(profileData)
        } else {
          console.error('Failed to fetch profile:', response.status)
        }
      } catch (error) {
        console.error('Error fetching user profile:', error)
      } finally {
        setIsProfileLoading(false)
      }
    }

    fetchUserProfile()
  }, [session?.user])

  const handleSignOut = () => {
    signOut({ callbackUrl: '/' })
  }

  // Close notification menu when clicking outside
  const handleClickOutside = (event: MouseEvent) => {
    const target = event.target as Element
    if (!target.closest('.notification-menu')) {
      setIsNotificationMenuOpen(false)
    }
  }

  // Add click outside listener
  useEffect(() => {
    if (isNotificationMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isNotificationMenuOpen])

  const getNavigationItems = () => {
    if (!session?.user) return []

    switch (session.user.role) {
      case 'BUYER':
        return [
          { href: '/buyer/dashboard', label: 'Dashboard', icon: Package },
          { href: '/map', label: 'Map', icon: MapPin },
          { href: '/listings', label: 'Listings', icon: Package },
          { href: '/orders', label: 'Orders', icon: Package },
          { href: '/messages', label: 'Messages', icon: MessageSquare },
          { href: '/ratings', label: 'Ratings', icon: Star },
          { href: '/notifications', label: 'Notifications', icon: Bell },
        ]
      case 'SUPPLIER':
        return [
          { href: '/supplier/dashboard', label: 'Dashboard', icon: Package },
          { href: '/supplier/listings', label: 'My Listings', icon: Package },
          { href: '/supplier/orders', label: 'Orders', icon: Package },
          { href: '/supplier/messages', label: 'Messages', icon: MessageSquare },
          { href: '/supplier/ratings', label: 'Ratings', icon: Star },
          { href: '/notifications', label: 'Notifications', icon: Bell },
        ]
      case 'ADMIN':
        return [
          { href: '/admin', label: 'Dashboard', icon: Package },
          { href: '/admin/users', label: 'Users', icon: User },
          { href: '/admin/suppliers', label: 'Suppliers', icon: Package },
          { href: '/admin/reports', label: 'Reports', icon: Package },
        ]
      default:
        return []
    }
  }

  const navigationItems = getNavigationItems()

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Brand */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              <Fish className="h-8 w-8 text-ocean-600" />
              <span className="ml-2 text-xl font-bold text-gray-900">
                Casiguran Fish Marketplace
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navigationItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-ocean-600 bg-ocean-50'
                      : 'text-gray-600 hover:text-ocean-600 hover:bg-ocean-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </div>

          {/* Notification Bell */}
          {session?.user && (
            <div className="hidden md:flex items-center">
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsNotificationMenuOpen(!isNotificationMenuOpen)
                    if (!isNotificationMenuOpen) {
                      refreshNotifications()
                    }
                  }}
                  className="relative p-2"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>

                {isNotificationMenuOpen && (
                  <Card className="absolute right-0 top-full mt-2 w-96 max-h-96 overflow-y-auto z-50 notification-menu">
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-semibold">Notifications</h3>
                          {unreadCount > 0 && (
                            <span className="text-sm text-gray-500">{unreadCount} unread</span>
                          )}
                        </div>
                        
                        {notifications.length === 0 ? (
                          <div className="text-center py-4 text-gray-500">
                            <Bell className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                            <p className="text-sm">No notifications</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {notifications.slice(0, 5).map((notification) => (
                              <div
                                key={notification.id}
                                className={`p-3 rounded-lg border ${
                                  notification.read ? 'bg-gray-50' : 'bg-blue-50 border-blue-200'
                                }`}
                              >
                                <div className="flex items-start justify-between">
                                  <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-medium text-gray-900 mb-1">
                                      {notification.title}
                                    </h4>
                                    <p className="text-xs text-gray-600 mb-2">
                                      {notification.message}
                                    </p>
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs text-gray-500">
                                        {new Date(notification.timestamp).toLocaleTimeString([], { 
                                          hour: '2-digit', 
                                          minute: '2-digit' 
                                        })}
                                      </span>
                                      <div className="flex space-x-1">
                                        {!notification.read && (
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => markAsRead(notification.id)}
                                            className="text-xs text-blue-600 hover:text-blue-700"
                                          >
                                            Mark read
                                          </Button>
                                        )}
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => removeNotification(notification.id)}
                                          className="text-xs text-red-600 hover:text-red-700"
                                        >
                                          Dismiss
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                            
                            {notifications.length > 5 && (
                              <div className="text-center pt-2">
                                <Link href="/notifications" className="text-sm text-blue-600 hover:text-blue-700">
                                  View all notifications
                                </Link>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}

          {/* User Menu */}
          <div className="hidden md:flex items-center space-x-4">
            {session?.user ? (
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center space-x-2"
                >
                  {isProfileLoading ? (
                    <div className="h-8 w-8 rounded-full bg-gray-200 animate-pulse" />
                  ) : userProfile?.profilePicture ? (
                    <img
                      src={userProfile.profilePicture}
                      alt="Profile"
                      className="h-8 w-8 rounded-full object-cover border-2 border-gray-200"
                      onError={(e) => {
                        console.error('Failed to load profile image:', userProfile.profilePicture)
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                  <span className="text-sm font-medium">
                    {userProfile?.name || session.user.name}
                  </span>
                  <ChevronDown className="h-4 w-4" />
                </Button>

                {isUserMenuOpen && (
                  <Card className="absolute right-0 top-full mt-2 w-48 z-50">
                    <CardContent className="p-2">
                      <div className="space-y-1">
                        <Link
                          href="/profile"
                          className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md"
                        >
                          <User className="h-4 w-4" />
                          <span>Profile</span>
                        </Link>
                        <Link
                          href="/settings"
                          className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md"
                        >
                          <Settings className="h-4 w-4" />
                          <span>Settings</span>
                        </Link>
                        <button
                          onClick={handleSignOut}
                          className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link href="/signin">
                  <Button variant="outline" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button variant="default" size="sm">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 py-4">
            <div className="space-y-2">
              {navigationItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center space-x-3 px-3 py-2 rounded-md text-base font-medium transition-colors ${
                      isActive
                        ? 'text-ocean-600 bg-ocean-50'
                        : 'text-gray-600 hover:text-ocean-600 hover:bg-ocean-50'
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
              
              {session?.user && (
                <div className="border-t border-gray-200 pt-4 mt-4">
                  <div className="flex items-center space-x-3 px-3 py-2">
                    {isProfileLoading ? (
                      <div className="h-10 w-10 rounded-full bg-gray-200 animate-pulse" />
                    ) : userProfile?.profilePicture ? (
                      <img
                        src={userProfile.profilePicture}
                        alt="Profile"
                        className="h-10 w-10 rounded-full object-cover border-2 border-gray-200"
                        onError={(e) => {
                          console.error('Failed to load mobile profile image:', userProfile.profilePicture)
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <User className="h-10 w-10 p-2 bg-gray-100 rounded-full text-gray-600" />
                    )}
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {userProfile?.name || session.user.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {session.user.role?.toLowerCase()}
                      </div>
                    </div>
                  </div>
                  <Link
                    href="/profile"
                    className="flex items-center space-x-3 px-3 py-2 text-base text-gray-600 hover:text-ocean-600 hover:bg-ocean-50 rounded-md"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <User className="h-5 w-5" />
                    <span>Profile</span>
                  </Link>
                  <button
                    onClick={() => {
                      handleSignOut()
                      setIsMobileMenuOpen(false)
                    }}
                    className="flex items-center space-x-3 w-full px-3 py-2 text-base text-red-600 hover:bg-red-50 rounded-md"
                  >
                    <LogOut className="h-5 w-5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
