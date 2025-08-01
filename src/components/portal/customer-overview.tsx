"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Wifi, DollarSign, FileText, AlertTriangle } from "lucide-react"

interface Customer {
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

interface CustomerOverviewProps {
  customer: Customer
}

export function CustomerOverview({ customer }: CustomerOverviewProps) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return <Badge className="bg-green-500">Active</Badge>
      case "SUSPENDED":
        return <Badge variant="secondary">Suspended</Badge>
      case "DISABLED":
        return <Badge variant="destructive">Disabled</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  const formatSpeed = (speed: number) => {
    if (speed >= 1000) {
      return `${(speed / 1000).toFixed(1)} Mbps`
    }
    return `${speed} Kbps`
  }

  const formatDataLimit = (limit?: number) => {
    if (!limit) return "Unlimited"
    if (limit >= 1024) {
      return `${(limit / 1024).toFixed(1)} GB`
    }
    return `${limit} MB`
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Account Status</CardTitle>
          <div className="w-4 h-4" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold mb-2">{customer.username}</div>
          {getStatusBadge(customer.status)}
        </CardContent>
      </Card>

      {customer.plan && (
        <>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Service Plan</CardTitle>
              <Wifi className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{customer.plan.name}</div>
              <p className="text-xs text-muted-foreground">
                {formatSpeed(customer.plan.downloadSpeed)} / {formatSpeed(customer.plan.uploadSpeed)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Cost</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${customer.plan.price.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">
                {customer.plan.billingCycle.toLowerCase()}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Data Limit</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatDataLimit(customer.plan.dataLimit)}</div>
              <p className="text-xs text-muted-foreground">
                Per billing cycle
              </p>
            </CardContent>
          </Card>
        </>
      )}

      {!customer.plan && (
        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              No Service Plan
            </CardTitle>
            <CardDescription>
              You don't have an active service plan. Please contact your ISP administrator to assign a plan to your account.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  )
}