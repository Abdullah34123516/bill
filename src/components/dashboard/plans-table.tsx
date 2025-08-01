"use client"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Settings, Users, DollarSign, Loader2, Trash2 } from "lucide-react"

interface Plan {
  id: string
  name: string
  description?: string
  price: number
  billingCycle: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY"
  downloadSpeed: number
  uploadSpeed: number
  dataLimit?: number
  isActive: boolean
  _count: {
    customers: number
  }
}

interface PlansTableProps {
  onRefresh: () => void
}

export function PlansTable({ onRefresh }: PlansTableProps) {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)

  useEffect(() => {
    fetchPlans()
  }, [])

  const fetchPlans = async () => {
    try {
      const response = await fetch("/api/plans")
      if (response.ok) {
        const data = await response.json()
        setPlans(data)
      } else {
        setError("Failed to fetch plans")
      }
    } catch (error) {
      setError("Error fetching plans")
    } finally {
      setLoading(false)
    }
  }

  const handleDeletePlan = async (planId: string) => {
    if (!confirm("Are you sure you want to delete this plan? This action cannot be undone.")) {
      return
    }

    setActionLoading(planId)
    setError(null)

    try {
      const response = await fetch(`/api/plans/${planId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        await fetchPlans()
        onRefresh()
      } else {
        const data = await response.json()
        setError(data.error || "Failed to delete plan")
      }
    } catch (error) {
      setError("Error deleting plan")
    } finally {
      setActionLoading(null)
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

  const formatBillingCycle = (cycle: string) => {
    switch (cycle) {
      case "DAILY":
        return "Daily"
      case "WEEKLY":
        return "Weekly"
      case "MONTHLY":
        return "Monthly"
      case "YEARLY":
        return "Yearly"
      default:
        return cycle
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Service Plans</CardTitle>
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
        <CardTitle>Service Plans</CardTitle>
        <CardDescription>
          Manage your service plans and pricing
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
                <TableHead>Name</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Billing Cycle</TableHead>
                <TableHead>Speed</TableHead>
                <TableHead>Data Limit</TableHead>
                <TableHead>Customers</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map((plan) => (
                <TableRow key={plan.id}>
                  <TableCell className="font-medium">
                    <div>
                      <div>{plan.name}</div>
                      {plan.description && (
                        <div className="text-sm text-muted-foreground">
                          {plan.description}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>${plan.price.toFixed(2)}</TableCell>
                  <TableCell>{formatBillingCycle(plan.billingCycle)}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div>↓ {formatSpeed(plan.downloadSpeed)}</div>
                      <div>↑ {formatSpeed(plan.uploadSpeed)}</div>
                    </div>
                  </TableCell>
                  <TableCell>{formatDataLimit(plan.dataLimit)}</TableCell>
                  <TableCell>{plan._count.customers}</TableCell>
                  <TableCell>
                    <Badge className={plan.isActive ? "bg-green-500" : "bg-red-500"}>
                      {plan.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedPlan(plan)}
                          >
                            <Settings className="w-4 h-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Plan Details</DialogTitle>
                            <DialogDescription>
                              View plan information and customer usage
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm font-medium">Name</label>
                              <p className="text-sm text-muted-foreground">{plan.name}</p>
                            </div>
                            {plan.description && (
                              <div>
                                <label className="text-sm font-medium">Description</label>
                                <p className="text-sm text-muted-foreground">{plan.description}</p>
                              </div>
                            )}
                            <div>
                              <label className="text-sm font-medium">Price</label>
                              <p className="text-sm text-muted-foreground">${plan.price.toFixed(2)}</p>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Billing Cycle</label>
                              <p className="text-sm text-muted-foreground">{formatBillingCycle(plan.billingCycle)}</p>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Speed</label>
                              <p className="text-sm text-muted-foreground">
                                Download: {formatSpeed(plan.downloadSpeed)}<br />
                                Upload: {formatSpeed(plan.uploadSpeed)}
                              </p>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Data Limit</label>
                              <p className="text-sm text-muted-foreground">{formatDataLimit(plan.dataLimit)}</p>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Active Customers</label>
                              <p className="text-sm text-muted-foreground">{plan._count.customers}</p>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Status</label>
                              <p className="text-sm text-muted-foreground">
                                {plan.isActive ? "Active" : "Inactive"}
                              </p>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeletePlan(plan.id)}
                        disabled={actionLoading === plan.id || plan._count.customers > 0}
                      >
                        {actionLoading === plan.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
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