"use client"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Pause, Play, Eye, Loader2 } from "lucide-react"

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
    downloadSpeed: number
    uploadSpeed: number
  }
  router?: {
    name: string
  }
  _count: {
    invoices: number
    sessions: number
  }
}

interface CustomersTableProps {
  onRefresh: () => void
}

export function CustomersTable({ onRefresh }: CustomersTableProps) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [plans, setPlans] = useState<any[]>([])
  const [routers, setRouters] = useState<any[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [newPlanId, setNewPlanId] = useState<string>("")

  useEffect(() => {
    fetchCustomers()
    fetchPlans()
    fetchRouters()
  }, [])

  const fetchCustomers = async () => {
    try {
      const response = await fetch("/api/customers")
      if (response.ok) {
        const data = await response.json()
        setCustomers(data)
      } else {
        setError("Failed to fetch customers")
      }
    } catch (error) {
      setError("Error fetching customers")
    } finally {
      setLoading(false)
    }
  }

  const fetchPlans = async () => {
    try {
      const response = await fetch("/api/plans")
      if (response.ok) {
        const data = await response.json()
        setPlans(data)
      }
    } catch (error) {
      console.error("Error fetching plans:", error)
    }
  }

  const fetchRouters = async () => {
    try {
      const response = await fetch("/api/routers")
      if (response.ok) {
        const data = await response.json()
        setRouters(data)
      }
    } catch (error) {
      console.error("Error fetching routers:", error)
    }
  }

  const handleCustomerAction = async (customerId: string, action: "suspend" | "activate") => {
    setActionLoading(customerId)
    setError(null)

    try {
      const response = await fetch(`/api/customers/${customerId}/${action}`, {
        method: "POST",
      })

      if (response.ok) {
        await fetchCustomers()
        onRefresh()
      } else {
        const data = await response.json()
        setError(data.error || `Failed to ${action} customer`)
      }
    } catch (error) {
      setError(`Error ${action}ing customer`)
    } finally {
      setActionLoading(null)
    }
  }

  const handlePlanChange = async () => {
    if (!selectedCustomer || !newPlanId) return

    setActionLoading(selectedCustomer.id)
    setError(null)

    try {
      const response = await fetch(`/api/customers/${selectedCustomer.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: newPlanId }),
      })

      if (response.ok) {
        await fetchCustomers()
        onRefresh()
        setSelectedCustomer(null)
        setNewPlanId("")
      } else {
        const data = await response.json()
        setError(data.error || "Failed to update customer plan")
      }
    } catch (error) {
      setError("Error updating customer plan")
    } finally {
      setActionLoading(null)
    }
  }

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

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Customers</CardTitle>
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
        <CardTitle>Customers</CardTitle>
        <CardDescription>
          Manage your customer accounts and their service plans
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert className="mb-4" variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="rounded-md border max-h-96 overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Router</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Invoices</TableHead>
                <TableHead>Sessions</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">{customer.username}</TableCell>
                  <TableCell>{customer.user.name || "N/A"}</TableCell>
                  <TableCell>{customer.plan?.name || "No Plan"}</TableCell>
                  <TableCell>{customer.router?.name || "N/A"}</TableCell>
                  <TableCell>{getStatusBadge(customer.status)}</TableCell>
                  <TableCell>{customer._count.invoices}</TableCell>
                  <TableCell>{customer._count.sessions}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedCustomer(customer)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Customer Details</DialogTitle>
                            <DialogDescription>
                              View and manage customer information
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <Label>Username</Label>
                              <p className="text-sm text-muted-foreground">{customer.username}</p>
                            </div>
                            <div>
                              <Label>Email</Label>
                              <p className="text-sm text-muted-foreground">{customer.user.email}</p>
                            </div>
                            <div>
                              <Label>Phone</Label>
                              <p className="text-sm text-muted-foreground">{customer.phone || "N/A"}</p>
                            </div>
                            <div>
                              <Label>Address</Label>
                              <p className="text-sm text-muted-foreground">{customer.address || "N/A"}</p>
                            </div>
                            <div>
                              <Label>Current Plan</Label>
                              <p className="text-sm text-muted-foreground">{customer.plan?.name || "No Plan"}</p>
                            </div>
                            <div>
                              <Label>Change Plan</Label>
                              <Select value={newPlanId} onValueChange={setNewPlanId}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a plan" />
                                </SelectTrigger>
                                <SelectContent>
                                  {plans.map((plan) => (
                                    <SelectItem key={plan.id} value={plan.id}>
                                      {plan.name} - ${plan.price}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <Button
                              onClick={handlePlanChange}
                              disabled={!newPlanId || actionLoading === customer.id}
                              className="w-full"
                            >
                              {actionLoading === customer.id && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              )}
                              Update Plan
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>

                      {customer.status === "ACTIVE" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCustomerAction(customer.id, "suspend")}
                          disabled={actionLoading === customer.id}
                        >
                          {actionLoading === customer.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Pause className="w-4 h-4" />
                          )}
                        </Button>
                      )}

                      {customer.status === "SUSPENDED" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCustomerAction(customer.id, "activate")}
                          disabled={actionLoading === customer.id}
                        >
                          {actionLoading === customer.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}