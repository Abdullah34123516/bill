"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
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

interface CustomerSessionsProps {
  customerId: string
}

export function CustomerSessions({ customerId }: CustomerSessionsProps) {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    fetchSessions()
  }, [customerId])

  const fetchSessions = async (sync = false) => {
    try {
      const params = new URLSearchParams()
      if (sync) params.append("sync", "true")

      const response = await fetch(`/api/sessions?${params}`)
      if (response.ok) {
        const data = await response.json()
        // Filter sessions for this customer
        const customerSessions = data.filter((session: Session) => session.customer.id === customerId)
        setSessions(customerSessions)
      }
    } catch (error) {
      console.error("Error fetching sessions:", error)
    } finally {
      setLoading(false)
      if (sync) setSyncing(false)
    }
  }

  const handleSync = () => {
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
              Your current internet connection sessions
            </CardDescription>
          </div>
          <Button
            onClick={handleSync}
            disabled={syncing}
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
      </CardHeader>
      <CardContent>
        <div className="rounded-md border max-h-96 overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>IP Address</TableHead>
                <TableHead>MAC Address</TableHead>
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
                  <TableCell className="font-mono">{session.ipAddress}</TableCell>
                  <TableCell className="font-mono">{session.macAddress || "N/A"}</TableCell>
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
            <p className="text-sm">You are currently not connected to the internet</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}