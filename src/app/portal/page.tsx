"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Wifi, DollarSign, FileText, Settings, RefreshCw, Loader2 } from "lucide-react"
import { CustomerOverview } from "@/components/portal/customer-overview"
import { CustomerSessions } from "@/components/portal/customer-sessions"
import { CustomerInvoices } from "@/components/portal/customer-invoices"
import { RealTimeNotifications } from "@/components/common/real-time-notifications"

interface CustomerData {
  id: string
  username: string
  status: "ACTIVE" | "SUSPENDED" | "DISABLED"
  phone?: string
  address?: string
  user: {
    email: string
    name?: string
  }
  plan?: {
    name: string
    description?: string
    price: number
    billingCycle: string
    downloadSpeed: number
    uploadSpeed: number
    dataLimit?: number
  }
  router?: {
    name: string
  }
}

export default function Portal() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [customerData, setCustomerData] = useState<CustomerData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === "loading") return

    if (!session || session.user.role !== "CUSTOMER") {
      router.push("/")
      return
    }

    fetchCustomerData()
  }, [session, status, router])

  const fetchCustomerData = async () => {
    try {
      const response = await fetch("/api/customers")
      if (response.ok) {
        const customers = await response.json()
        if (customers.length > 0) {
          setCustomerData(customers[0])
        }
      }
    } catch (error) {
      console.error("Error fetching customer data:", error)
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

  if (!customerData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Customer data not found</h1>
          <p className="text-muted-foreground">Please contact your ISP administrator</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Customer Portal</h1>
          <p className="text-muted-foreground">
            Welcome back, {customerData.user.name || customerData.username}
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <RealTimeNotifications />
          <Button onClick={fetchCustomerData} variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <CustomerOverview customer={customerData} />

      <Tabs defaultValue="sessions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sessions">Active Sessions</TabsTrigger>
          <TabsTrigger value="invoices">Invoices & Payments</TabsTrigger>
          <TabsTrigger value="account">Account Details</TabsTrigger>
        </TabsList>

        <TabsContent value="sessions" className="space-y-4">
          <CustomerSessions customerId={customerData.id} />
        </TabsContent>

        <TabsContent value="invoices" className="space-y-4">
          <CustomerInvoices customerId={customerData.id} />
        </TabsContent>

        <TabsContent value="account" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Account Details</CardTitle>
              <CardDescription>
                Your account information and service details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold mb-4">Personal Information</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Username</label>
                      <p className="text-sm">{customerData.username}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Email</label>
                      <p className="text-sm">{customerData.user.email}</p>
                    </div>
                    {customerData.user.name && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Full Name</label>
                        <p className="text-sm">{customerData.user.name}</p>
                      </div>
                    )}
                    {customerData.phone && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Phone</label>
                        <p className="text-sm">{customerData.phone}</p>
                      </div>
                    )}
                    {customerData.address && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Address</label>
                        <p className="text-sm">{customerData.address}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-4">Service Information</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Account Status</label>
                      <div className="mt-1">
                        {customerData.status === "ACTIVE" && (
                          <Badge className="bg-green-500">Active</Badge>
                        )}
                        {customerData.status === "SUSPENDED" && (
                          <Badge variant="secondary">Suspended</Badge>
                        )}
                        {customerData.status === "DISABLED" && (
                          <Badge variant="destructive">Disabled</Badge>
                        )}
                      </div>
                    </div>
                    {customerData.router && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Router</label>
                        <p className="text-sm">{customerData.router.name}</p>
                      </div>
                    )}
                    {customerData.plan && (
                      <>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Service Plan</label>
                          <p className="text-sm font-medium">{customerData.plan.name}</p>
                          {customerData.plan.description && (
                            <p className="text-xs text-muted-foreground">{customerData.plan.description}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Connection Speed</label>
                          <p className="text-sm">
                            {customerData.plan.downloadSpeed / 1000} Mbps / {customerData.plan.uploadSpeed / 1000} Mbps
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Data Limit</label>
                          <p className="text-sm">
                            {customerData.plan.dataLimit 
                              ? `${customerData.plan.dataLimit >= 1024 ? (customerData.plan.dataLimit / 1024).toFixed(1) + ' GB' : customerData.plan.dataLimit + ' MB'}`
                              : 'Unlimited'
                            }
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Billing Cycle</label>
                          <p className="text-sm capitalize">{customerData.plan.billingCycle.toLowerCase()}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Monthly Cost</label>
                          <p className="text-sm font-medium">${customerData.plan.price.toFixed(2)}</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}