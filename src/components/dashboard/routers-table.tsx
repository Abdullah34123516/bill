"use client"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Router as RouterIcon, RefreshCw, Wifi, Loader2, Trash2 } from "lucide-react"

interface Router {
  id: string
  name: string
  host: string
  port: number
  isActive: boolean
  lastSync?: string
  _count: {
    customers: number
  }
}

interface RoutersTableProps {
  onRefresh: () => void
}

export function RoutersTable({ onRefresh }: RoutersTableProps) {
  const [routers, setRouters] = useState<Router[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedRouter, setSelectedRouter] = useState<Router | null>(null)

  useEffect(() => {
    fetchRouters()
  }, [])

  const fetchRouters = async () => {
    try {
      const response = await fetch("/api/routers")
      if (response.ok) {
        const data = await response.json()
        setRouters(data)
      } else {
        setError("Failed to fetch routers")
      }
    } catch (error) {
      setError("Error fetching routers")
    } finally {
      setLoading(false)
    }
  }

  const handleSyncCustomers = async (routerId: string) => {
    setActionLoading(routerId)
    setError(null)

    try {
      const response = await fetch(`/api/routers/${routerId}/sync`, {
        method: "POST",
      })

      if (response.ok) {
        await fetchRouters()
        onRefresh()
      } else {
        const data = await response.json()
        setError(data.error || "Failed to sync customers")
      }
    } catch (error) {
      setError("Error syncing customers")
    } finally {
      setActionLoading(null)
    }
  }

  const handleDeleteRouter = async (routerId: string) => {
    if (!confirm("Are you sure you want to delete this router? This action cannot be undone.")) {
      return
    }

    setActionLoading(routerId)
    setError(null)

    try {
      const response = await fetch(`/api/routers/${routerId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        await fetchRouters()
        onRefresh()
      } else {
        const data = await response.json()
        setError(data.error || "Failed to delete router")
      }
    } catch (error) {
      setError("Error deleting router")
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Routers</CardTitle>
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
        <CardTitle>Routers</CardTitle>
        <CardDescription>
          Manage your MikroTik routers and sync customer accounts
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
                <TableHead>Host</TableHead>
                <TableHead>Port</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Customers</TableHead>
                <TableHead>Last Sync</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {routers.map((router) => (
                <TableRow key={router.id}>
                  <TableCell className="font-medium">{router.name}</TableCell>
                  <TableCell className="font-mono">{router.host}</TableCell>
                  <TableCell>{router.port}</TableCell>
                  <TableCell>
                    <Badge className={router.isActive ? "bg-green-500" : "bg-red-500"}>
                      {router.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>{router._count.customers}</TableCell>
                  <TableCell>
                    {router.lastSync
                      ? new Date(router.lastSync).toLocaleString()
                      : "Never"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedRouter(router)}
                          >
                            <RouterIcon className="w-4 h-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Router Details</DialogTitle>
                            <DialogDescription>
                              View router information and connection details
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm font-medium">Name</label>
                              <p className="text-sm text-muted-foreground">{router.name}</p>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Host</label>
                              <p className="text-sm text-muted-foreground font-mono">{router.host}</p>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Port</label>
                              <p className="text-sm text-muted-foreground">{router.port}</p>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Status</label>
                              <p className="text-sm text-muted-foreground">
                                {router.isActive ? "Active" : "Inactive"}
                              </p>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Last Sync</label>
                              <p className="text-sm text-muted-foreground">
                                {router.lastSync
                                  ? new Date(router.lastSync).toLocaleString()
                                  : "Never"}
                              </p>
                            </div>
                            <div>
                              <label className="text-sm font-medium">Connected Customers</label>
                              <p className="text-sm text-muted-foreground">{router._count.customers}</p>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSyncCustomers(router.id)}
                        disabled={actionLoading === router.id}
                      >
                        {actionLoading === router.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RefreshCw className="w-4 h-4" />
                        )}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteRouter(router.id)}
                        disabled={actionLoading === router.id}
                      >
                        {actionLoading === router.id ? (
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