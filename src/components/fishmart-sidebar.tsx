"use client"

import * as React from "react"
import {
  LayoutDashboardIcon,
  PackageIcon,
  MessageSquareIcon,
  StarIcon,
  MapPinIcon,
  ShoppingCartIcon,
  UsersIcon,
  SettingsIcon,
  BellIcon,
  UserIcon,
  LogOutIcon,
  BarChartIcon,
  TruckIcon,
  FileTextIcon,
  GlobeIcon,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useSession, signOut } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { useRouter, usePathname } from "next/navigation"
import { useNotifications } from "@/components/providers/notification-provider"
import { Badge } from "@/components/ui/badge"

const getNavItems = (role: string) => {
  const baseItems = [
    {
      title: "Dashboard",
      url: role === 'ADMIN' ? "/admin" : role === 'SUPPLIER' ? "/supplier/dashboard" : "/buyer/dashboard",
      icon: LayoutDashboardIcon,
    },
  ]

  switch (role) {
    case 'ADMIN':
      return [
        ...baseItems,
        {
          title: "Users",
          url: "/admin/users",
          icon: UsersIcon,
        },
        {
          title: "Suppliers",
          url: "/admin/suppliers",
          icon: PackageIcon,
        },
        {
          title: "Reports",
          url: "/admin/reports",
          icon: BarChartIcon,
        },
        {
          title: "Notifications",
          url: "/notifications",
          icon: BellIcon,
        },
        {
          title: "Notifications",
          url: "/notifications",
          icon: BellIcon,
        },
        {
          title: "Website",
          url: "/",
          icon: GlobeIcon,
        },
      ]
    
    case 'SUPPLIER':
      return [
        ...baseItems,
        {
          title: "My Listings",
          url: "/supplier/listings",
          icon: PackageIcon,
        },
        {
          title: "Orders",
          url: "/supplier/orders",
          icon: TruckIcon,
        },
        {
          title: "Messages",
          url: "/supplier/messages",
          icon: MessageSquareIcon,
        },
        {
          title: "Ratings",
          url: "/supplier/ratings",
          icon: StarIcon,
        },
        {
          title: "Notifications",
          url: "/notifications",
          icon: BellIcon,
        },
        {
          title: "Website",
          url: "/",
          icon: GlobeIcon,
        },
      ]
    
    case 'BUYER':
    default:
      return [
        ...baseItems,
        {
          title: "Browse Fish",
          url: "/listings",
          icon: PackageIcon,
        },
        {
          title: "Map View",
          url: "/map",
          icon: MapPinIcon,
        },
        {
          title: "My Orders",
          url: "/orders",
          icon: ShoppingCartIcon,
        },
        {
          title: "Messages",
          url: "/messages",
          icon: MessageSquareIcon,
        },
        {
          title: "Ratings",
          url: "/ratings",
          icon: StarIcon,
        },
        {
          title: "Notifications",
          url: "/notifications",
          icon: BellIcon,
        },
        {
          title: "Website",
          url: "/",
          icon: GlobeIcon,
        },
      ]
  }
}

export function FishMartSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const { unreadCount } = useNotifications()
  const user = session?.user

  const navItems = getNavItems(user?.role || 'BUYER')

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/' })
  }

  const handleNavigation = (url: string) => {
    router.push(url)
  }

  const isActive = (url: string): boolean => {
    if (!pathname) return false
    return pathname === url || pathname.startsWith(url + '/')
  }

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="p-2 sm:p-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1 sm:data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <div className="flex items-center gap-2 px-1 sm:px-2 py-1 sm:py-1.5">
                <div className="flex h-6 w-6 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <PackageIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs sm:text-sm font-semibold truncate">FishMart</span>
                  <span className="text-xs text-muted-foreground truncate hidden xs:block">
                    {user?.role === 'ADMIN' ? 'Admin Panel' : 
                     user?.role === 'SUPPLIER' ? 'Supplier Portal' : 
                     'Buyer Portal'}
                  </span>
                </div>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-1 sm:px-2">
        <SidebarMenu className="space-y-1">
          {navItems.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                onClick={() => handleNavigation(item.url)}
                isActive={isActive(item.url)}
                className="w-full justify-start h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
              >
                <item.icon className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span className="truncate">{item.title}</span>
                {item.title === "Messages" && unreadCount > 0 && (
                  <Badge variant="destructive" className="ml-auto h-4 w-4 sm:h-5 sm:w-5 rounded-full p-0 text-xs flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Badge>
                )}
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-2 sm:p-4">
        <SidebarMenu className="space-y-1">
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => handleNavigation('/profile')}
              className="w-full justify-start h-8 sm:h-9 px-2 sm:px-3"
            >
              <UserIcon className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
              <div className="flex flex-col items-start min-w-0 flex-1">
                <span className="text-xs sm:text-sm font-medium truncate">{user?.name || 'Guest'}</span>
                <span className="text-xs text-muted-foreground truncate hidden sm:block">{user?.email || 'guest@fishmart.com'}</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleSignOut}
              className="w-full justify-start text-destructive hover:text-destructive h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
            >
              <LogOutIcon className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
              <span className="truncate">Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}