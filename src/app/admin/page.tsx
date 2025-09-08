import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { Users, Shield, BarChart3, Settings, AlertTriangle, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { FishMartCards } from '@/components/fishmart-cards'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

export default async function AdminPage() {
  const session = await getServerSession(authOptions)
  
  if (!session?.user) {
    redirect('/auth/signin')
  }

  if (session.user.role !== 'ADMIN') {
    redirect('/')
  }

  return (
    <SidebarProvider>
      <FishMartSidebar variant="inset" />
      <SidebarInset>
        <FishMartHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              {/* Quick Actions */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Admin Actions</CardTitle>
              <CardDescription>
                Manage the Casiguran Fish Marketplace platform
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4">
                <Button variant="default" size="lg">
                  <Users className="h-5 w-5 mr-2" />
                  Manage Users
                </Button>
                <Button variant="outline" size="lg">
                  <Shield className="h-5 w-5 mr-2" />
                  Verify Suppliers
                </Button>
                <Button variant="outline" size="lg">
                  <AlertTriangle className="h-5 w-5 mr-2" />
                  View Reports
                </Button>
                <Button variant="outline" size="lg">
                  <Settings className="h-5 w-5 mr-2" />
                  Platform Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

              {/* KPI Cards */}
              <FishMartCards 
                userRole="ADMIN" 
                stats={{
                  totalUsers: 156,
                  activeSuppliers: 23,
                  totalListings: 89,
                  totalOrders: 342,
                }}
              />

              {/* Platform Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Activity */}
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Platform Activity</CardTitle>
                    <CardDescription>
                      Latest actions and events
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center p-3 bg-gray-50 rounded-lg">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">New supplier registered</p>
                          <p className="text-xs text-gray-600">Juan Reyes • 2 hours ago</p>
                        </div>
                      </div>

                      <div className="flex items-center p-3 bg-gray-50 rounded-lg">
                        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">Supplier verification completed</p>
                          <p className="text-xs text-gray-600">Maria dela Cruz • 4 hours ago</p>
                        </div>
                      </div>

                      <div className="flex items-center p-3 bg-gray-50 rounded-lg">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full mr-3"></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">New fish species added</p>
                          <p className="text-xs text-gray-600">Tamban • 1 day ago</p>
                        </div>
                      </div>

                      <div className="flex items-center p-3 bg-gray-50 rounded-lg">
                        <div className="w-2 h-2 bg-red-500 rounded-full mr-3"></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">User reported for spam</p>
                          <p className="text-xs text-gray-600">Anonymous • 2 days ago</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* System Health */}
                <Card>
                  <CardHeader>
                    <CardTitle>System Health</CardTitle>
                    <CardDescription>
                      Platform performance and status
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div className="flex items-center">
                          <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                          <span className="text-sm font-medium">Database</span>
                        </div>
                        <span className="text-sm text-green-600">Healthy</span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div className="flex items-center">
                          <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                          <span className="text-sm font-medium">API Services</span>
                        </div>
                        <span className="text-sm text-green-600">Online</span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div className="flex items-center">
                          <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                          <span className="text-sm font-medium">Real-time Updates</span>
                        </div>
                        <span className="text-sm text-green-600">Active</span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                        <div className="flex items-center">
                          <div className="w-3 h-3 bg-yellow-500 rounded-full mr-3"></div>
                          <span className="text-sm font-medium">Storage</span>
                        </div>
                        <span className="text-sm text-yellow-600">75% Used</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
