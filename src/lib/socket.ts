import { Server } from 'socket.io';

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

type SocketEvent = SessionUpdate | BillingUpdate | CustomerUpdate | SystemNotification;

export const setupSocket = (io: Server) => {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    // Join role-based rooms
    socket.on('join-role', (role: 'ISP_OWNER' | 'CUSTOMER') => {
      socket.join(role);
      console.log(`Client ${socket.id} joined ${role} room`);
    });

    // Join customer-specific room
    socket.on('join-customer', (customerId: string) => {
      socket.join(`customer-${customerId}`);
      console.log(`Client ${socket.id} joined customer-${customerId} room`);
    });

    // Handle router-specific room for ISP owners
    socket.on('join-router', (routerId: string) => {
      socket.join(`router-${routerId}`);
      console.log(`Client ${socket.id} joined router-${routerId} room`);
    });

    // Session updates
    socket.on('session-update', (update: SessionUpdate) => {
      // Broadcast to all ISP owners
      io.to('ISP_OWNER').emit('session-update', update);
      
      // Send to specific customer
      if (update.data.customerId) {
        io.to(`customer-${update.data.customerId}`).emit('session-update', update);
      }
    });

    // Billing updates
    socket.on('billing-update', (update: BillingUpdate) => {
      // Broadcast to all ISP owners
      io.to('ISP_OWNER').emit('billing-update', update);
      
      // Send to specific customer
      if (update.data.customerId) {
        io.to(`customer-${update.data.customerId}`).emit('billing-update', update);
      }
    });

    // Customer updates
    socket.on('customer-update', (update: CustomerUpdate) => {
      // Broadcast to all ISP owners
      io.to('ISP_OWNER').emit('customer-update', update);
      
      // Send to specific customer
      if (update.data.customerId) {
        io.to(`customer-${update.data.customerId}`).emit('customer-update', update);
      }
    });

    // System notifications
    socket.on('system-notification', (notification: SystemNotification) => {
      // Broadcast to all ISP owners
      io.to('ISP_OWNER').emit('system-notification', notification);
      
      // Broadcast to all clients if it's a system-wide alert
      if (notification.type === 'system_alert' && notification.data.severity === 'error') {
        io.emit('system-notification', notification);
      }
    });

    // Handle request for active sessions sync
    socket.on('request-sessions-sync', (routerId?: string) => {
      // This would trigger a sync from the MikroTik router
      // The actual sync logic would be handled by the API routes
      console.log(`Sessions sync requested for router: ${routerId || 'all'}`);
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });

    // Send welcome message
    socket.emit('connected', {
      message: 'Connected to ISP Management System',
      timestamp: new Date().toISOString(),
    });
  });
};

// Helper functions to emit updates from API routes
export const emitSessionUpdate = (io: Server, update: SessionUpdate) => {
  io.emit('session-update', update);
};

export const emitBillingUpdate = (io: Server, update: BillingUpdate) => {
  io.emit('billing-update', update);
};

export const emitCustomerUpdate = (io: Server, update: CustomerUpdate) => {
  io.emit('customer-update', update);
};

export const emitSystemNotification = (io: Server, notification: SystemNotification) => {
  io.emit('system-notification', notification);
};