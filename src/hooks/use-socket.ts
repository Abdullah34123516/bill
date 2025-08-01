"use client"

import { useEffect, useRef } from "react"
import { io, Socket } from "socket.io-client"
import { useSession } from "next-auth/react"

interface SessionUpdate {
  type: 'session_started' | 'session_ended';
  data: {
    sessionId: string;
    customerId: string;
    username: string;
    ipAddress: string;
    routerName: string;
    uptime?: number;
    downloadBytes?: bigint;
    uploadBytes?: bigint;
  };
}

interface BillingUpdate {
  type: 'invoice_created' | 'invoice_paid' | 'payment_processed';
  data: {
    invoiceId: string;
    invoiceNo: string;
    customerId: string;
    amount: number;
    status: string;
    username: string;
  };
}

interface CustomerUpdate {
  type: 'customer_suspended' | 'customer_activated' | 'customer_created';
  data: {
    customerId: string;
    username: string;
    status: string;
    reason?: string;
  };
}

interface SystemNotification {
  type: 'router_synced' | 'system_alert';
  data: {
    message: string;
    severity: 'info' | 'warning' | 'error';
    timestamp: string;
  };
}

type SocketEvent = SessionUpdate | BillingUpdate | CustomerUpdate | SystemNotification

export function useSocket() {
  const { data: session } = useSession()
  const socketRef = useRef<Socket | null>(null)
  const reconnectAttempts = useRef(0)
  const maxReconnectAttempts = 5

  useEffect(() => {
    if (!session) return

    const connectSocket = () => {
      socketRef.current = io(process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000', {
        transports: ['websocket', 'polling'],
        timeout: 10000,
        reconnection: true,
        reconnectionAttempts: maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
      })

      const socket = socketRef.current

      socket.on('connect', () => {
        console.log('Socket connected:', socket.id)
        reconnectAttempts.current = 0

        // Join appropriate rooms based on user role
        if (session.user.role === 'ISP_OWNER') {
          socket.emit('join-role', 'ISP_OWNER')
        } else if (session.user.role === 'CUSTOMER') {
          socket.emit('join-role', 'CUSTOMER')
          if (session.user.customerId) {
            socket.emit('join-customer', session.user.customerId)
          }
        }
      })

      socket.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason)
      })

      socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error)
        reconnectAttempts.current++
        
        if (reconnectAttempts.current >= maxReconnectAttempts) {
          console.log('Max reconnection attempts reached')
        }
      })

      // Handle real-time updates
      socket.on('session-update', (update: SessionUpdate) => {
        console.log('Session update:', update)
        // This will be handled by the components that subscribe to updates
      })

      socket.on('billing-update', (update: BillingUpdate) => {
        console.log('Billing update:', update)
        // This will be handled by the components that subscribe to updates
      })

      socket.on('customer-update', (update: CustomerUpdate) => {
        console.log('Customer update:', update)
        // This will be handled by the components that subscribe to updates
      })

      socket.on('system-notification', (notification: SystemNotification) => {
        console.log('System notification:', notification)
        // This will be handled by the components that subscribe to updates
      })

      socket.on('connected', (data: any) => {
        console.log('Socket connection confirmed:', data)
      })
    }

    connectSocket()

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [session])

  // Functions to emit events
  const requestSessionsSync = (routerId?: string) => {
    if (socketRef.current) {
      socketRef.current.emit('request-sessions-sync', routerId)
    }
  }

  const joinRouterRoom = (routerId: string) => {
    if (socketRef.current) {
      socketRef.current.emit('join-router', routerId)
    }
  }

  const leaveRouterRoom = (routerId: string) => {
    if (socketRef.current) {
      socketRef.current.emit('leave-router', routerId)
    }
  }

  // Event subscription helpers
  const onSessionUpdate = (callback: (update: SessionUpdate) => void) => {
    if (socketRef.current) {
      socketRef.current.on('session-update', callback)
    }
  }

  const onBillingUpdate = (callback: (update: BillingUpdate) => void) => {
    if (socketRef.current) {
      socketRef.current.on('billing-update', callback)
    }
  }

  const onCustomerUpdate = (callback: (update: CustomerUpdate) => void) => {
    if (socketRef.current) {
      socketRef.current.on('customer-update', callback)
    }
  }

  const onSystemNotification = (callback: (notification: SystemNotification) => void) => {
    if (socketRef.current) {
      socketRef.current.on('system-notification', callback)
    }
  }

  // Cleanup event listeners
  const offSessionUpdate = (callback: (update: SessionUpdate) => void) => {
    if (socketRef.current) {
      socketRef.current.off('session-update', callback)
    }
  }

  const offBillingUpdate = (callback: (update: BillingUpdate) => void) => {
    if (socketRef.current) {
      socketRef.current.off('billing-update', callback)
    }
  }

  const offCustomerUpdate = (callback: (update: CustomerUpdate) => void) => {
    if (socketRef.current) {
      socketRef.current.off('customer-update', callback)
    }
  }

  const offSystemNotification = (callback: (notification: SystemNotification) => void) => {
    if (socketRef.current) {
      socketRef.current.off('system-notification', callback)
    }
  }

  return {
    socket: socketRef.current,
    connected: socketRef.current?.connected || false,
    requestSessionsSync,
    joinRouterRoom,
    leaveRouterRoom,
    onSessionUpdate,
    onBillingUpdate,
    onCustomerUpdate,
    onSystemNotification,
    offSessionUpdate,
    offBillingUpdate,
    offCustomerUpdate,
    offSystemNotification,
  }
}