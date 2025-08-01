"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  DollarSign, 
  FileText, 
  Calendar, 
  TrendingUp, 
  Users, 
  AlertTriangle,
  Loader2,
  Plus,
  RefreshCw
} from "lucide-react"

interface BillingReport {
  period: {
    start: string
    end: string
  }
  summary: {
    totalInvoiced: number
    totalCollected: number
    outstandingAmount: number
    totalCustomers: number
    activeCustomers: number
    suspendedCustomers: number
  }
  revenueByPlan: Record<string, { revenue: number; customers: number }>
  paymentMethods: Record<string, number>
  invoices: Array<{
    id: string
    invoiceNo: string
    amount: number
    status: string
    dueDate: string
    paidDate?: string
    customer: {
      username: string
      name: string
    }
  }>
  payments: Array<{
    id: string
    amount: number
    method: string
    status: string
    createdAt: string
    invoice: {
      invoiceNo: string
      customer: {
        username: string
        name: string
      }
    }
  }>
}

interface BillingManagementProps {
  onRefresh: () => void
}

export function BillingManagement({ onRefresh }: BillingManagementProps) {
  const [report, setReport] = useState<BillingReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showCreateInvoice, setShowCreateInvoice] = useState(false)
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  })

  useEffect(() => {
    fetchBillingReport()
  }, [dateRange])

  const fetchBillingReport = async () => {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      params.append('startDate', dateRange.start)
      params.append('endDate', dateRange.end)

      const response = await fetch(`/api/billing?${params}`)
      if (response.ok) {
        const data = await response.json()
        setReport(data)
      } else {
        setError("Failed to fetch billing report")
      }
    } catch (error) {
      setError("Error fetching billing report")
    } finally {
      setLoading(false)
    }
  }

  const handleBillingAction = async (action: string) => {
    setActionLoading(action)
    setError(null)

    try {
      const response = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })

      if (response.ok) {
        const result = await response.json()
        alert(result.message || "Operation completed successfully")
        await fetchBillingReport()
        onRefresh()
      } else {
        const data = await response.json()
        setError(data.error || "Operation failed")
      }
    } catch (error) {
      setError("Error performing billing operation")
    } finally {
      setActionLoading(null)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return <Badge className="bg-green-500">Paid</Badge>
      case "PENDING":
        return <Badge variant="secondary">Pending</Badge>
      case "OVERDUE":
        return <Badge variant="destructive">Overdue</Badge>
      case "CANCELLED":
        return <Badge variant="outline">Cancelled</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Billing Management</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Billing Management</CardTitle>
            <CardDescription>
              Manage invoices, payments, and billing operations
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => handleBillingAction("generate-monthly-invoices")}
              disabled={actionLoading === "generate-monthly-invoices"}
              variant="outline"
            >
              {actionLoading === "generate-monthly-invoices" ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <FileText className="w-4 h-4 mr-2" />
              )}
              Generate Invoices
            </Button>
            <Button
              onClick={() => handleBillingAction("check-overdue-invoices")}
              disabled={actionLoading === "check-overdue-invoices"}
              variant="outline"
            >
              {actionLoading === "check-overdue-invoices" ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <AlertTriangle className="w-4 h-4 mr-2" />
              )}
              Check Overdue
            </Button>
            <Button onClick={fetchBillingReport} variant="outline" size="sm">
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert className="mb-4" variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Date Range Selector */}
        <div className="flex gap-4 mb-6">
          <div>
            <Label htmlFor="startDate">Start Date</Label>
            <Input
              id="startDate"
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="endDate">End Date</Label>
            <Input
              id="endDate"
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
            />
          </div>
        </div>

        {report && (
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="invoices">Invoices</TabsTrigger>
              <TabsTrigger value="payments">Payments</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Invoiced</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(report.summary.totalInvoiced)}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Collected</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(report.summary.totalCollected)}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Outstanding</CardTitle>
                    <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(report.summary.outstandingAmount)}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Active Customers</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{report.summary.activeCustomers}</div>
                    <p className="text-xs text-muted-foreground">
                      {report.summary.suspendedCustomers} suspended
                    </p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="invoices" className="space-y-4">
              <div className="rounded-md border max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Paid Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.invoices.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-medium">{invoice.invoiceNo}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{invoice.customer.username}</div>
                            <div className="text-sm text-muted-foreground">{invoice.customer.name}</div>
                          </div>
                        </TableCell>
                        <TableCell>{formatCurrency(invoice.amount)}</TableCell>
                        <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                        <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                        <TableCell>{invoice.paidDate ? formatDate(invoice.paidDate) : "N/A"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="payments" className="space-y-4">
              <div className="rounded-md border max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell>{formatDate(payment.createdAt)}</TableCell>
                        <TableCell>{payment.invoice.invoiceNo}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{payment.invoice.customer.username}</div>
                            <div className="text-sm text-muted-foreground">{payment.invoice.customer.name}</div>
                          </div>
                        </TableCell>
                        <TableCell>{formatCurrency(payment.amount)}</TableCell>
                        <TableCell className="capitalize">{payment.method.toLowerCase()}</TableCell>
                        <TableCell>
                          <Badge className={payment.status === 'COMPLETED' ? 'bg-green-500' : 'bg-yellow-500'}>
                            {payment.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="analytics" className="space-y-4">
              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Revenue by Plan</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(report.revenueByPlan).map(([plan, data]) => (
                        <div key={plan} className="flex justify-between items-center">
                          <div>
                            <div className="font-medium">{plan}</div>
                            <div className="text-sm text-muted-foreground">{data.customers} customers</div>
                          </div>
                          <div className="font-medium">{formatCurrency(data.revenue)}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Payment Methods</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(report.paymentMethods).map(([method, amount]) => (
                        <div key={method} className="flex justify-between items-center">
                          <div className="font-medium capitalize">{method.toLowerCase()}</div>
                          <div className="font-medium">{formatCurrency(amount)}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  )
}