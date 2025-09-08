"use client"

import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useSession } from "next-auth/react"
import { Bell, Search, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useNotifications } from "@/components/providers/notification-provider"
import { useRouter, usePathname } from "next/navigation"
import { useState, useEffect } from "react"

export function FishMartHeader() {
  const { data: session } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const { unreadCount } = useNotifications()
  const [breadcrumb, setBreadcrumb] = useState("Dashboard")
  
  const getPageTitle = () => {
    if (!session?.user) return "FishMart"
    
    switch (session.user.role) {
      case 'ADMIN':
        return "Admin Dashboard"
      case 'SUPPLIER':
        return "Supplier Dashboard"
      case 'BUYER':
      default:
        return "Buyer Dashboard"
    }
  }

  useEffect(() => {
    const getBreadcrumb = () => {
      const segments = pathname.split('/').filter(Boolean)
      
      if (segments.length === 0) return "Dashboard"
      
      const lastSegment = segments[segments.length - 1]
      return lastSegment.charAt(0).toUpperCase() + lastSegment.slice(1).replace('-', ' ')
    }
    
    setBreadcrumb(getBreadcrumb())
  }, [pathname])

  return (
    <header className="group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 flex h-12 shrink-0 items-center gap-1 border-b transition-[width,height] ease-linear">
      <div className="flex w-full items-center gap-1 px-2 sm:px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mr-1 sm:mr-2 h-4"
        />
        
        {/* Mobile-first title and breadcrumb */}
        <div className="flex flex-1 items-center gap-1 sm:gap-2 min-w-0">
          <h1 className="text-sm sm:text-base lg:text-lg font-semibold truncate">
            {getPageTitle()}
          </h1>
          <span className="text-xs sm:text-sm text-muted-foreground hidden xs:inline">/</span>
          <span className="text-xs sm:text-sm text-muted-foreground truncate hidden xs:inline">
            {breadcrumb}
          </span>
        </div>
        
        {/* Mobile-first action buttons */}
        <div className="flex items-center gap-1 sm:gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/notifications')}
            className="relative h-8 w-8 sm:h-9 sm:w-9 p-0 sm:px-2"
          >
            <Bell className="h-3 w-3 sm:h-4 sm:w-4" />
            {unreadCount > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-4 w-4 sm:h-5 sm:w-5 rounded-full p-0 text-xs flex items-center justify-center"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </Badge>
            )}
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/search')}
            className="h-8 w-8 sm:h-9 sm:w-9 p-0 sm:px-2"
          >
            <Search className="h-3 w-3 sm:h-4 sm:w-4" />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/profile')}
            className="flex items-center gap-1 sm:gap-2 h-8 w-8 sm:h-9 sm:w-auto p-0 sm:px-2"
          >
            <User className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden md:inline text-xs sm:text-sm truncate max-w-20 lg:max-w-none">
              {session?.user?.name || 'Guest'}
            </span>
          </Button>
        </div>
      </div>
    </header>
  )
}