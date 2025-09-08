import { TrendingDownIcon, TrendingUpIcon, PackageIcon, UsersIcon, ShoppingCartIcon, MapPinIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface FishMartCardsProps {
  userRole?: string
  stats?: {
    totalListings?: number
    totalOrders?: number
    totalRevenue?: number
    activeSuppliers?: number
    totalUsers?: number
    totalSpent?: number
    favoriteSuppliers?: number
    lastOrderDate?: string
    avgRating?: number
  }
}

export function FishMartCards({ userRole = 'BUYER', stats }: FishMartCardsProps) {
  const getCardsForRole = () => {
    switch (userRole) {
      case 'SUPPLIER':
        return [
          {
            title: "My Listings",
            value: stats?.totalListings || 0,
            description: "Active fish listings",
            trend: "+12.5%",
            trendIcon: TrendingUpIcon,
            trendColor: "text-green-600",
            icon: PackageIcon,
            iconColor: "text-blue-600",
            iconBg: "bg-blue-100",
          },
          {
            title: "Total Orders",
            value: stats?.totalOrders || 0,
            description: "Orders received",
            trend: "+8.2%",
            trendIcon: TrendingUpIcon,
            trendColor: "text-green-600",
            icon: ShoppingCartIcon,
            iconColor: "text-green-600",
            iconBg: "bg-green-100",
          },
          {
            title: "Revenue",
            value: `₱${(stats?.totalRevenue || 0).toLocaleString()}`,
            description: "Total earnings",
            trend: "+15.3%",
            trendIcon: TrendingUpIcon,
            trendColor: "text-green-600",
            icon: TrendingUpIcon,
            iconColor: "text-purple-600",
            iconBg: "bg-purple-100",
          },
          {
            title: "Rating",
            value: stats?.avgRating ? stats.avgRating.toFixed(1) : "N/A",
            description: "Average rating",
            trend: "+0.2",
            trendIcon: TrendingUpIcon,
            trendColor: "text-green-600",
            icon: TrendingUpIcon,
            iconColor: "text-orange-600",
            iconBg: "bg-orange-100",
          },
        ]
      
      case 'ADMIN':
        return [
          {
            title: "Total Users",
            value: stats?.totalUsers || 0,
            description: "Registered users",
            trend: "+5.2%",
            trendIcon: TrendingUpIcon,
            trendColor: "text-green-600",
            icon: UsersIcon,
            iconColor: "text-blue-600",
            iconBg: "bg-blue-100",
          },
          {
            title: "Active Suppliers",
            value: stats?.activeSuppliers || 0,
            description: "Suppliers with listings",
            trend: "+3.1%",
            trendIcon: TrendingUpIcon,
            trendColor: "text-green-600",
            icon: PackageIcon,
            iconColor: "text-green-600",
            iconBg: "bg-green-100",
          },
          {
            title: "Total Listings",
            value: stats?.totalListings || 0,
            description: "Fish listings available",
            trend: "+12.5%",
            trendIcon: TrendingUpIcon,
            trendColor: "text-green-600",
            icon: PackageIcon,
            iconColor: "text-purple-600",
            iconBg: "bg-purple-100",
          },
          {
            title: "Total Orders",
            value: stats?.totalOrders || 0,
            description: "Orders processed",
            trend: "+8.7%",
            trendIcon: TrendingUpIcon,
            trendColor: "text-green-600",
            icon: ShoppingCartIcon,
            iconColor: "text-orange-600",
            iconBg: "bg-orange-100",
          },
        ]
      
      case 'BUYER':
      default:
        return []
    }
  }

  const cards = getCardsForRole()

  return (
    <div className="*:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-4 grid grid-cols-1 gap-3 px-3 sm:gap-4 sm:px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card lg:px-6">
      {cards.map((card, index) => (
        <Card key={index} className="@container/card">
          <CardHeader className="relative p-3 sm:p-6">
            <CardDescription className="text-xs sm:text-sm">{card.description}</CardDescription>
            <CardTitle className="@[250px]/card:text-2xl sm:text-3xl text-xl sm:text-2xl font-semibold tabular-nums">
              {card.value}
            </CardTitle>
            <div className="absolute right-2 top-2 sm:right-4 sm:top-4">
              <Badge variant="outline" className={`flex gap-1 rounded-lg text-xs ${card.trendColor}`}>
                <card.trendIcon className="size-2 sm:size-3" />
                <span className="hidden xs:inline">{card.trend}</span>
                <span className="xs:hidden">+</span>
              </Badge>
            </div>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 text-xs sm:text-sm p-3 sm:p-6">
            <div className="line-clamp-1 flex gap-1 sm:gap-2 font-medium">
              {card.title} <card.trendIcon className="size-3 sm:size-4" />
            </div>
            <div className="text-muted-foreground">
              {card.description}
            </div>
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}
