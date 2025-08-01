"use client"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RefreshCw, Wifi, Loader2 } from "lucide-react"

interface Session {
  id: string
  sessionId: string
  ipAddress: string
  macAddress?: string
  uptime: number
  downloadBytes: bigint
  uploadBytes: bigint
  startedAt: string
  customer: {
    id: string
    username: string
    user: {
      name?: string
      email: string
    }
    plan?: {
      name: string
      downloadSpeed: number
      uploadSpeed: number
    }
  }
  router: {
    name: string
  }
}

export function SessionsTable() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [selectedRouter, setSelectedRouter] = useState<string>("all")
  const [routers, setRouters] = useState<any[]>([])

  useEffect(() => {
    fetchSessions()
    fetchRouters()
  }, [])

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

  const fetchSessions = async (sync = false) => {
    try {
      const params = new URLSearchParams()
      if (sync) params.append("sync", "true")
      if (selectedRouter !== "all") params.append("routerId", selectedRouter)

      const response = await fetch(`/api/sessions?${params}`)
      if (response.ok) {
        const data = await response.json()
        setSessions(data)
      }
    } catch (error) {
      console.error("Error fetching sessions:", error)
    } finally {
      setLoading(false)
      if (sync) setSyncing(false)
    }
  }

  const handleSync = () => {
    if (selectedRouter === "all") return
    setSyncing(true)
    fetchSessions(true)
  }

  const formatBytes = (bytes: bigint) => {
    const bytesNum = Number(bytes)
    if (bytesNum === 0) return "0 B"
    const k = 1024
    const sizes = ["B", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytesNum) / Math.log(k))
    return parseFloat((bytesNum / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`
    } else if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`
    } else {
      return `${secs}s`
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Active Sessions</CardTitle>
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
            <CardTitle>Active Sessions</CardTitle>
            <CardDescription>
              Real-time monitoring of connected customers
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Select value={selectedRouter} onValueChange={setSelectedRouter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select router" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Routers</SelectItem>
                {routers.map((router) => (
                  <SelectItem key={router.id} value={router.id}>
                    {router.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={handleSync}
              disabled={syncing || selectedRouter === "all"}
              variant="outline"
            >
              {syncing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Sync
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border max-h-96 overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>MAC Address</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Router</TableHead>
                <TableHead>Uptime</TableHead>
                <TableHead>Download</TableHead>
                <TableHead>Upload</TableHead>
                <TableHead>Started</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((session) => (
                <TableRow key={session.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{session.customer.username}</div>
                      <div className="text-sm text-muted-foreground">
                        {session.customer.user.name || session.customer.user.email}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono">{session.ipAddress}</TableCell>
                  <TableCell className="font-mono">{session.macAddress || "N/A"}</TableCell>
                  <TableCell>
                    {session.customer.plan ? (
                      <div>
                        <div className="font-medium">{session.customer.plan.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {session.customer.plan.downloadSpeed / 1000}Mbps / {session.customer.plan.uploadSpeed / 1000}Mbps
                        </div>
                      </div>
                    ) : (
                      <Badge variant="secondary">No Plan</Badge>
                    )}
                  </TableCell>
                  <TableCell>{session.router.name}</TableCell>
                  <TableCell>{formatUptime(session.uptime)}</TableCell>
                  <TableCell>{formatBytes(session.downloadBytes)}</TableCell>
                  <TableCell>{formatBytes(session.uploadBytes)}</TableCell>
                  <TableCell>
                    {new Date(session.startedAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {sessions.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Wifi className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No active sessions found</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}