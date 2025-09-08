'use client'

import { useState } from 'react'
import { useMultiSession } from '@/hooks/useMultiSession'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { User, Building, Shield, LogOut, Users } from 'lucide-react'
import toast from 'react-hot-toast'

export default function MultiSessionLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [userType, setUserType] = useState<'BUYER' | 'SUPPLIER' | 'ADMIN'>('BUYER')
  const [isLoading, setIsLoading] = useState(false)

  const {
    buyer,
    supplier,
    admin,
    currentUser,
    hasMultipleSessions,
    loginAsUser,
    logoutUser,
    switchToUser,
    isLoggedInAs
  } = useMultiSession()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      toast.error('Please fill in all fields')
      return
    }

    setIsLoading(true)
    try {
      const result = await loginAsUser(email, password, userType)
      
      if (result.success) {
        toast.success(`Successfully logged in as ${userType}`)
        setEmail('')
        setPassword('')
      } else {
        toast.error(result.error || 'Login failed')
      }
    } catch (error) {
      toast.error('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = async (userType?: 'BUYER' | 'SUPPLIER' | 'ADMIN') => {
    try {
      await logoutUser(userType)
      if (userType) {
        toast.success(`Logged out from ${userType}`)
      } else {
        toast.success('Logged out from all accounts')
      }
    } catch (error) {
      toast.error('Logout failed')
    }
  }

  const getCurrentUserDisplay = () => {
    if (!currentUser) return 'Not logged in'
    
    const type = currentUser.sessionPrefix || currentUser.role
    return `${currentUser.name || currentUser.email} (${type})`
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Current Session Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Multi-Session Status
          </CardTitle>
          <CardDescription>
            Manage multiple user accounts simultaneously
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current User */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-blue-600" />
              <span className="font-medium">Current User:</span>
              <span className="text-gray-700">{getCurrentUserDisplay()}</span>
            </div>
            {hasMultipleSessions && (
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Multiple Sessions Active
              </Badge>
            )}
          </div>

          {/* Session Status Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Buyer Status */}
            <div className={`p-4 rounded-lg border-2 ${
              isLoggedInAs('BUYER') ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-blue-600" />
                  <span className="font-medium">Buyer</span>
                </div>
                {isLoggedInAs('BUYER') && (
                  <Badge variant="default" className="bg-green-600">Active</Badge>
                )}
              </div>
              {buyer ? (
                <div className="space-y-2">
                  <p className="text-sm text-gray-700">{buyer.name || buyer.email}</p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => switchToUser('BUYER')}
                      disabled={currentUser?.sessionPrefix === 'BUYER'}
                    >
                      Switch To
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleLogout('BUYER')}
                    >
                      <LogOut className="h-3 w-3 mr-1" />
                      Logout
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500">Not logged in</p>
              )}
            </div>

            {/* Supplier Status */}
            <div className={`p-4 rounded-lg border-2 ${
              isLoggedInAs('SUPPLIER') ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-orange-600" />
                  <span className="font-medium">Supplier</span>
                </div>
                {isLoggedInAs('SUPPLIER') && (
                  <Badge variant="default" className="bg-green-600">Active</Badge>
                )}
              </div>
              {supplier ? (
                <div className="space-y-2">
                  <p className="text-sm text-gray-700">{supplier.name || supplier.email}</p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => switchToUser('SUPPLIER')}
                      disabled={currentUser?.sessionPrefix === 'SUPPLIER'}
                    >
                      Switch To
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleLogout('SUPPLIER')}
                    >
                      <LogOut className="h-3 w-3 mr-1" />
                      Logout
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500">Not logged in</p>
              )}
            </div>

            {/* Admin Status */}
            <div className={`p-4 rounded-lg border-2 ${
              isLoggedInAs('ADMIN') ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-purple-600" />
                  <span className="font-medium">Admin</span>
                </div>
                {isLoggedInAs('ADMIN') && (
                  <Badge variant="default" className="bg-green-600">Active</Badge>
                )}
              </div>
              {admin ? (
                <div className="space-y-2">
                  <p className="text-sm text-gray-700">{admin.name || admin.email}</p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => switchToUser('ADMIN')}
                      disabled={currentUser?.sessionPrefix === 'ADMIN'}
                    >
                      Switch To
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleLogout('ADMIN')}
                    >
                      <LogOut className="h-3 w-3 mr-1" />
                      Logout
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500">Not logged in</p>
              )}
            </div>
          </div>

          {/* Logout All Button */}
          {hasMultipleSessions && (
            <div className="flex justify-center pt-4">
              <Button
                variant="destructive"
                onClick={() => handleLogout()}
                className="flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                Logout All Accounts
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Login Form */}
      <Card>
        <CardHeader>
          <CardTitle>Login as New User Type</CardTitle>
          <CardDescription>
            Add another user type to your current session
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                User Type
              </label>
              <div className="flex gap-2">
                {(['BUYER', 'SUPPLIER', 'ADMIN'] as const).map((type) => (
                  <Button
                    key={type}
                    type="button"
                    variant={userType === type ? 'default' : 'outline'}
                    onClick={() => setUserType(type)}
                    className="flex items-center gap-2"
                  >
                    {type === 'BUYER' && <User className="h-4 w-4" />}
                    {type === 'SUPPLIER' && <Building className="h-4 w-4" />}
                    {type === 'ADMIN' && <Shield className="h-4 w-4" />}
                    {type}
                  </Button>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? 'Logging in...' : `Login as ${userType}`}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
