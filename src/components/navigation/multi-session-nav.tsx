'use client'

import { useMultiSession } from '@/hooks/useMultiSession'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { User, Building, Shield, LogOut, Users } from 'lucide-react'
import { useState } from 'react'

export default function MultiSessionNav() {
  const {
    buyer,
    supplier,
    admin,
    currentUser,
    hasMultipleSessions,
    switchToUser,
    logoutUser
  } = useMultiSession()
  
  const [showDropdown, setShowDropdown] = useState(false)

  if (!currentUser) return null

  const getCurrentUserDisplay = () => {
    const type = currentUser.sessionPrefix || currentUser.role
    return `${currentUser.name || currentUser.email} (${type})`
  }

  const getIconForUserType = (userType: string) => {
    switch (userType) {
      case 'BUYER': return <User className="h-4 w-4" />
      case 'SUPPLIER': return <Building className="h-4 w-4" />
      case 'ADMIN': return <Shield className="h-4 w-4" />
      default: return <User className="h-4 w-4" />
    }
  }

  return (
    <div className="relative">
      <Button
        variant="outline"
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2"
      >
        <Users className="h-4 w-4" />
        {getCurrentUserDisplay()}
        {hasMultipleSessions && (
          <Badge variant="secondary" className="ml-1 bg-green-100 text-green-800 text-xs">
            Multi
          </Badge>
        )}
      </Button>

      {showDropdown && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium text-gray-900">Current Session</h3>
              {hasMultipleSessions && (
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  Multiple Active
                </Badge>
              )}
            </div>
            
            <div className="space-y-3">
              {/* Current User */}
              <div className="flex items-center justify-between p-2 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-2">
                  {getIconForUserType(currentUser.sessionPrefix || currentUser.role)}
                  <span className="text-sm font-medium">{getCurrentUserDisplay()}</span>
                </div>
                <Badge variant="default" className="bg-blue-600">Active</Badge>
              </div>

              {/* Other Active Sessions */}
              {buyer && (currentUser.sessionPrefix !== 'BUYER') && (
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-blue-600" />
                    <span className="text-sm">{buyer.name || buyer.email} (BUYER)</span>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        switchToUser('BUYER')
                        setShowDropdown(false)
                      }}
                    >
                      Switch
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => logoutUser('BUYER')}
                    >
                      <LogOut className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )}

              {supplier && (currentUser.sessionPrefix !== 'SUPPLIER') && (
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-orange-600" />
                    <span className="text-sm">{supplier.name || supplier.email} (SUPPLIER)</span>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        switchToUser('SUPPLIER')
                        setShowDropdown(false)
                      }}
                    >
                      Switch
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => logoutUser('SUPPLIER')}
                    >
                      <LogOut className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )}

              {admin && (currentUser.sessionPrefix !== 'ADMIN') && (
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-purple-600" />
                    <span className="text-sm">{admin.name || admin.email} (ADMIN)</span>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        switchToUser('ADMIN')
                        setShowDropdown(false)
                      }}
                    >
                      Switch
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => logoutUser('ADMIN')}
                    >
                      <LogOut className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="mt-4 pt-3 border-t border-gray-200">
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    window.open('/multi-session', '_blank')
                    setShowDropdown(false)
                  }}
                >
                  <Users className="h-4 w-4 mr-1" />
                  Manage Sessions
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    logoutUser()
                    setShowDropdown(false)
                  }}
                >
                  <LogOut className="h-4 w-4 mr-1" />
                  Logout All
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
