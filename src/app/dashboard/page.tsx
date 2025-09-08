import { AppSidebar } from "@/components/app-sidebar"
import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { DataTable } from "@/components/data-table"
import { SectionCards } from "@/components/section-cards"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

// Sample data for the dashboard
const data = {
  "recent_orders": [
    {
      "id": "ORD-001",
      "customer": "Maria Santos",
      "product": "Fresh Bangus",
      "amount": 2500,
      "status": "Completed",
      "date": "2024-01-15"
    },
    {
      "id": "ORD-002", 
      "customer": "Juan Reyes",
      "product": "Tilapia",
      "amount": 1800,
      "status": "Pending",
      "date": "2024-01-15"
    }
  ]
}

export default function Page() {
  return (
    <SidebarProvider>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <SectionCards />
              <div className="px-4 lg:px-6">
                <ChartAreaInteractive />
              </div>
              <DataTable data={data.recent_orders.map((order, index) => ({
                id: index + 1,
                header: order.product,
                type: 'Order',
                status: order.status,
                target: order.customer,
                limit: `₱${order.amount}`,
                reviewer: order.date
              }))} />
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
