"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useSocket } from "@/hooks/use-socket"
import { useToast } from "@/hooks/use-toast"
import { 
  Wifi, 
  DollarSign, 
  User, 
  AlertTriangle, 
  Info, 
  CheckCircle, 
  XCircle,
  Bell,
  RefreshCw
} from "lucide-react"

interface Notification {
  id: string
  type: 'session' | 'billing' | 'customer' | 'system'
  title: string
  message: string
  timestamp: Date
  severity: 'info' | 'warning' | 'error' | 'success'
  read: boolean
  data?: any
}

export function RealTimeNotifications() {
  const { socket, connected, onSessionUpdate, onBillingUpdate, onCustomerUpdate, onSystemNotification } = useSocket()
  const { toast } = useToast()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  const addNotification = (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: `notification-${Date.now()}-${Math.random()}`,
      timestamp: new Date(),
      read: false,
    }

    setNotifications(prev => [newNotification, ...prev])
    setUnreadCount(prev => prev + 1)

    // Show toast notification
    toast({
      title: notification.title,
      description: notification.message,
      variant: notification.severity === 'error' ? 'destructive' : 'default',
    })
  }

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    setUnreadCount(0)
  }

  const clearNotifications = () => {
    setNotifications([])
    setUnreadCount(0)
  }

  useEffect(() => {
    if (!socket || !connected) return

    // Session updates
    const handleSessionUpdate = (update: any) => {
      if (update.type === 'session_started') {
        addNotification({
          type: 'session',
          title: 'Session Started',
          message: `${update.data.username} connected from ${update.data.ipAddress}`,
          severity: 'success',
          data: update,
        })
      } else if (update.type === 'session_ended') {
        addNotification({
          type: 'session',
          title: 'Session Ended',
          message: `${update.data.username} disconnected`,
          severity: 'info',
          data: update,
        })
      }
    }

    // Billing updates
    const handleBillingUpdate = (update: any) => {
      if (update.type === 'invoice_created') {
        addNotification({
          type: 'billing',
          title: 'Invoice Created',
          message: `Invoice ${update.data.invoiceNo} for ${update.data.username} - $${update.data.amount}`,
          severity: 'info',
          data: update,
        })
      } else if (update.type === 'invoice_paid') {
        addNotification({
          type: 'billing',
          title: 'Invoice Paid',
          message: `${update.data.username} paid invoice ${update.data.invoiceNo}`,
          severity: 'success',
          data: update,
        })
      } else if (update.type === 'payment_processed') {
        addNotification({
          type: 'billing',
          title: 'Payment Processed',
          message: `Payment of $${update.data.amount} processed for ${update.data.username}`,
          severity: 'success',
          data: update,
        })
      }
    }

    // Customer updates
    const handleCustomerUpdate = (update: any) => {
      if (update.type === 'customer_created') {
        addNotification({
          type: 'customer',
          title: 'Customer Created',
          message: `New customer ${update.data.username} registered`,
          severity: 'success',
          data: update,
        })
      } else if (update.type === 'customer_suspended') {
        addNotification({
          type: 'customer',
          title: 'Customer Suspended',
          message: `${update.data.username} account suspended${update.data.reason ? `: ${update.data.reason}` : ''}`,
          severity: 'warning',
          data: update,
        })
      } else if (update.type === 'customer_activated') {
        addNotification({
          type: 'customer',
          title: 'Customer Activated',
          message: `${update.data.username} account activated`,
          severity: 'success',
          data: update,
        })
      }
    }

    // System notifications
    const handleSystemNotification = (notification: any) => {
      addNotification({
        type: 'system',
        title: 'System Notification',
        message: notification.data.message,
        severity: notification.data.severity,
        data: notification,
      })
    }

    // Subscribe to events
    onSessionUpdate(handleSessionUpdate)
    onBillingUpdate(handleBillingUpdate)
    onCustomerUpdate(handleCustomerUpdate)
    onSystemNotification(handleSystemNotification)

    return () => {
      // Cleanup
      if (socket) {
        socket.off('session-update', handleSessionUpdate)
        socket.off('billing-update', handleBillingUpdate)
        socket.off('customer-update', handleCustomerUpdate)
        socket.off('system-notification', handleSystemNotification)
      }
    }
  }, [socket, connected, onSessionUpdate, onBillingUpdate, onCustomerUpdate, onSystemNotification, toast])

  const getIcon = (type: string) => {
    switch (type) {
      case 'session':
        return <Wifi className="h-4 w-4" />
      case 'billing':
        return <DollarSign className="h-4 w-4" />
      case 'customer':
        return <User className="h-4 w-4" />
      case 'system':
        return <AlertTriangle className="h-4 w-4" />
      default:
        return <Info className="h-4 w-4" />
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <Info className="h-4 w-4 text-blue-500" />
    }
  }

  const formatTime = (date: Date) => {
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

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            <CardTitle className="text-lg">Real-time Updates</CardTitle>
            {unreadCount > 0 && (
              <Badge variant="destructive" className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                {unreadCount}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-xs text-muted-foreground">
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>
        <CardDescription>
          Live notifications from your ISP management system
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between items-center">
          <div className="text-sm text-muted-foreground">
            {notifications.length} notifications
          </div>
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                Mark all read
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={clearNotifications}>
              Clear
            </Button>
          </div>
        </div>

        <ScrollArea className="h-64 w-full">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Bell className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No notifications</p>
              <p className="text-sm">Real-time updates will appear here</p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded-lg border transition-colors ${
                    notification.read ? 'bg-muted/30' : 'bg-background border-primary/20'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-0.5">
                      {getIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-medium truncate">
                          {notification.title}
                        </h4>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {getSeverityIcon(notification.severity)}
                          {!notification.read && (
                            <div className="w-2 h-2 rounded-full bg-primary" />
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {notification.message}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-muted-foreground">
                          {formatTime(notification.timestamp)}
                        </span>
                        {!notification.read && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-xs"
                            onClick={() => markAsRead(notification.id)}
                          >
                            Mark read
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  )
}