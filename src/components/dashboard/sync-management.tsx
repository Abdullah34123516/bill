"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  RefreshCw as Sync, 
  RefreshCw, 
  Users, 
  Wifi, 
  Clock, 
  CheckCircle, 
  XCircle,
  AlertTriangle,
  Loader2
} from "lucide-react"

interface RouterStatus {
  id: string
  name: string
  lastSync?: string
  isActive: boolean
  customers: number
  activeSessions: number
}

interface SyncManagementProps {
  onRefresh: () => void
}

export function SyncManagement({ onRefresh }: SyncManagementProps) {
  const [syncStatus, setSyncStatus] = useState<{ routers: RouterStatus[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedRouter, setSelectedRouter] = useState<RouterStatus | null>(null)
  const [syncResults, setSyncResults] = useState<any>(null)

  useEffect(() => {
    fetchSyncStatus()
  }, [])

  const fetchSyncStatus = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/sync")
      if (response.ok) {
        const data = await response.json()
        setSyncStatus(data)
      } else {
        setError("Failed to fetch sync status")
      }
    } catch (error) {
      setError("Error fetching sync status")
    } finally {
      setLoading(false)
    }
  }

  const handleSyncAction = async (action: string, routerId?: string) => {
    setActionLoading(action + (routerId ? `-${routerId}` : ''))
    setError(null)

    try {
      const response = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, routerId }),
      })

      if (response.ok) {
        const result = await response.json()
        
        if (action === 'full-sync') {
          setSyncResults(result)
        } else {
          alert(result.message || "Sync operation completed successfully")
        }
        
        await fetchSyncStatus()
        onRefresh()
      } else {
        const data = await response.json()
        setError(data.error || "Sync operation failed")
      }
    } catch (error) {
      setError("Error performing sync operation")
    } finally {
      setActionLoading(null)
    }
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Never"
    return new Date(dateString).toLocaleString()
  }

  const formatRelativeTime = (dateString?: string) => {
    if (!dateString) return "Never"
    
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (days > 0) return `${days}d ago`
    if (hours > 0) return `${hours}h ago`
    if (minutes > 0) return `${minutes}m ago`
    return 'Just now'
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Sync Management</CardTitle>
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
            <CardTitle>MikroTik Sync Management</CardTitle>
            <CardDescription>
              Manage synchronization with MikroTik routers and ensure data consistency
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => handleSyncAction("full-sync")}
              disabled={actionLoading === "full-sync"}
              variant="outline"
            >
              {actionLoading === "full-sync" ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Sync className="w-4 h-4 mr-2" />
              )}
              Full Sync
            </Button>
            <Button onClick={fetchSyncStatus} variant="outline" size="sm">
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

        {syncStatus && (
          <div className="space-y-4">
            <div className="rounded-md border max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Router</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Customers</TableHead>
                    <TableHead>Active Sessions</TableHead>
                    <TableHead>Last Sync</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {syncStatus.routers.map((router) => (
                    <TableRow key={router.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{router.name}</div>
                          <div className="text-sm text-muted-foreground">
                            ID: {router.id}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${router.isActive ? 'bg-green-500' : 'bg-red-500'}`} />
                          {router.isActive ? (
                            <Badge className="bg-green-500">Active</Badge>
                          ) : (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-muted-foreground" />
                          {router.customers}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Wifi className="w-4 h-4 text-muted-foreground" />
                          {router.activeSessions}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <div className="text-sm">{formatRelativeTime(router.lastSync)}</div>
                            <div className="text-xs text-muted-foreground">
                              {formatDate(router.lastSync)}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSyncAction("sync-customers", router.id)}
                            disabled={actionLoading === `sync-customers-${router.id}` || !router.isActive}
                          >
                            {actionLoading === `sync-customers-${router.id}` ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Users className="w-4 h-4" />
                            )}
                          </Button>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSyncAction("sync-sessions", router.id)}
                            disabled={actionLoading === `sync-sessions-${router.id}` || !router.isActive}
                          >
                            {actionLoading === `sync-sessions-${router.id}` ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Wifi className="w-4 h-4" />
                            )}
                          </Button>
                          
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedRouter(router)}
                                disabled={!router.isActive}
                              >
                                <Sync className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Reconcile Router</DialogTitle>
                                <DialogDescription>
                                  Perform full reconciliation for {router.name}. This will sync customers, sessions, and resolve any conflicts.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <Alert>
                                  <AlertTriangle className="h-4 w-4" />
                                  <AlertDescription>
                                    Reconciliation will compare the database with the MikroTik router and make changes to ensure consistency. This operation may take a few minutes.
                                  </AlertDescription>
                                </Alert>
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <label className="font-medium">Router Name</label>
                                    <p className="text-muted-foreground">{router.name}</p>
                                  </div>
                                  <div>
                                    <label className="font-medium">Status</label>
                                    <p className="text-muted-foreground">{router.isActive ? 'Active' : 'Inactive'}</p>
                                  </div>
                                  <div>
                                    <label className="font-medium">Customers</label>
                                    <p className="text-muted-foreground">{router.customers}</p>
                                  </div>
                                  <div>
                                    <label className="font-medium">Active Sessions</label>
                                    <p className="text-muted-foreground">{router.activeSessions}</p>
                                  </div>
                                  <div className="col-span-2">
                                    <label className="font-medium">Last Sync</label>
                                    <p className="text-muted-foreground">{formatDate(router.lastSync)}</p>
                                  </div>
                                </div>
                              </div>
                              <DialogFooter>
                                <Button
                                  onClick={() => handleSyncAction("reconcile-router", router.id)}
                                  disabled={actionLoading === `reconcile-router-${router.id}`}
                                >
                                  {actionLoading === `reconcile-router-${router.id}` ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  ) : (
                                    <Sync className="w-4 h-4 mr-2" />
                                  )}
                                  Reconcile Router
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {syncStatus.routers.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Sync className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No routers configured</p>
                <p className="text-sm">Add a MikroTik router to start syncing</p>
              </div>
            )}
          </div>
        )}

        {/* Full Sync Results Dialog */}
        <Dialog open={!!syncResults} onOpenChange={() => setSyncResults(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Full Sync Results</DialogTitle>
              <DialogDescription>
                Results from full synchronization across all routers
              </DialogDescription>
            </DialogHeader>
            {syncResults && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                  <div>
                    <label className="text-sm font-medium">Total Routers</label>
                    <p className="text-lg font-bold">{syncResults.results?.length || 0}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Successful</label>
                    <p className="text-lg font-bold text-green-600">
                      {syncResults.results?.filter((r: any) => r.success).length || 0}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {syncResults.results?.map((result: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {result.success ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500" />
                        )}
                        <div>
                          <div className="font-medium">{result.routerName}</div>
                          <div className="text-sm text-muted-foreground">
                            {result.success ? 'Success' : 'Failed'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        {result.changes && (
                          <div className="text-xs text-muted-foreground">
                            Added: {result.changes.customersAdded} customers, {result.changes.sessionsAdded} sessions
                          </div>
                        )}
                        {!result.success && (
                          <div className="text-xs text-red-600">
                            {result.message}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <DialogFooter>
              <Button onClick={() => setSyncResults(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}