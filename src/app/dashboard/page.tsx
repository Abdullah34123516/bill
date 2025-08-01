"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Users, Wifi, DollarSign, Router, Plus, RefreshCw } from "lucide-react"
import { CustomersTable } from "@/components/dashboard/customers-table"
import { SessionsTable } from "@/components/dashboard/sessions-table"
import { RoutersTable } from "@/components/dashboard/routers-table"
import { PlansTable } from "@/components/dashboard/plans-table"
import { AddRouterDialog } from "@/components/dashboard/add-router-dialog"
import { AddCustomerDialog } from "@/components/dashboard/add-customer-dialog"
import { AddPlanDialog } from "@/components/dashboard/add-plan-dialog"
import { DashboardStats } from "@/components/dashboard/dashboard-stats"
import { RealTimeNotifications } from "@/components/common/real-time-notifications"
import { BillingManagement } from "@/components/dashboard/billing-management"
import { SyncManagement } from "@/components/dashboard/sync-management"

interface DashboardData {
  totalCustomers: number
  activeCustomers: number
  suspendedCustomers: number
  activeSessions: number
  totalRouters: number
  monthlyRevenue: number
  pendingInvoices: number
}

export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAddRouter, setShowAddRouter] = useState(false)
  const [showAddCustomer, setShowAddCustomer] = useState(false)
  const [showAddPlan, setShowAddPlan] = useState(false)

  useEffect(() => {
    if (status === "loading") return

    if (!session || session.user.role !== "ISP_OWNER") {
      router.push("/")
      return
    }

    fetchDashboardData()
  }, [session, status, router])

  const fetchDashboardData = async () => {
    try {
      const [customers, sessions, routers, invoices] = await Promise.all([
        fetch("/api/customers").then(res => res.json()),
        fetch("/api/sessions").then(res => res.json()),
        fetch("/api/routers").then(res => res.json()),
        fetch("/api/invoices").then(res => res.json()),
      ])

      const totalCustomers = customers.length
      const activeCustomers = customers.filter((c: any) => c.status === "ACTIVE").length
      const suspendedCustomers = customers.filter((c: any) => c.status === "SUSPENDED").length
      const activeSessions = sessions.length
      const totalRouters = routers.length
      const monthlyRevenue = invoices
        .filter((inv: any) => inv.status === "PAID")
        .reduce((sum: number, inv: any) => sum + inv.amount, 0)
      const pendingInvoices = invoices.filter((inv: any) => inv.status === "PENDING").length

      setDashboardData({
        totalCustomers,
        activeCustomers,
        suspendedCustomers,
        activeSessions,
        totalRouters,
        monthlyRevenue,
        pendingInvoices,
      })
    } catch (error) {
      console.error("Error fetching dashboard data:", error)
    } finally {
      setLoading(false)
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!dashboardData) {
    return <div>Error loading dashboard</div>
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">ISP Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {session?.user?.name || "ISP Owner"}
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <RealTimeNotifications />
          <Button onClick={fetchDashboardData} variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <DashboardStats data={dashboardData} />

      <Tabs defaultValue="customers" className="space-y-4">
        <TabsList>
          <TabsTrigger value="customers">Customers</TabsTrigger>
          <TabsTrigger value="sessions">Active Sessions</TabsTrigger>
          <TabsTrigger value="routers">Routers</TabsTrigger>
          <TabsTrigger value="plans">Plans</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
          <TabsTrigger value="sync">Sync</TabsTrigger>
        </TabsList>

        <TabsContent value="customers" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold">Customer Management</h2>
            <Button onClick={() => setShowAddCustomer(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Customer
            </Button>
          </div>
          <CustomersTable onRefresh={fetchDashboardData} />
        </TabsContent>

        <TabsContent value="sessions" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold">Active Sessions</h2>
            <Badge variant="secondary">{dashboardData.activeSessions} online</Badge>
          </div>
          <SessionsTable />
        </TabsContent>

        <TabsContent value="routers" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold">Router Management</h2>
            <Button onClick={() => setShowAddRouter(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Router
            </Button>
          </div>
          <RoutersTable onRefresh={fetchDashboardData} />
        </TabsContent>

        <TabsContent value="plans" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold">Service Plans</h2>
            <Button onClick={() => setShowAddPlan(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Plan
            </Button>
          </div>
          <PlansTable onRefresh={fetchDashboardData} />
        </TabsContent>

        <TabsContent value="billing" className="space-y-4">
          <BillingManagement onRefresh={fetchDashboardData} />
        </TabsContent>

        <TabsContent value="sync" className="space-y-4">
          <SyncManagement onRefresh={fetchDashboardData} />
        </TabsContent>
      </Tabs>

      <AddRouterDialog 
        open={showAddRouter} 
        onOpenChange={setShowAddRouter}
        onSuccess={fetchDashboardData}
      />
      
      <AddCustomerDialog 
        open={showAddCustomer} 
        onOpenChange={setShowAddCustomer}
        onSuccess={fetchDashboardData}
      />
      
      <AddPlanDialog 
        open={showAddPlan} 
        onOpenChange={setShowAddPlan}
        onSuccess={fetchDashboardData}
      />
    </div>
  )
}