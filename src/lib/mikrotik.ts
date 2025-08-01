// Import RouterOSAPI dynamically to avoid build-time issues
let RouterOSAPI: any
import { db } from '@/lib/db'

export interface MikroTikCredentials {
  host: string
  port: number
  username: string
  password: string
}

export interface PPPoESecret {
  id: string
  name: string
  password: string
  service: string
  profile: string
  callerId: string
  disabled: boolean
  comment: string
}

export interface ActiveSession {
  id: string
  name: string
  address: string
  callerId: string
  uptime: string
  encoding: string
  sessionIdleTimeout: string
  bytesIn: number
  bytesOut: number
  packetsIn: number
  packetsOut: number
}

export class MikroTikAPI {
  private connection: any = null
  private credentials: MikroTikCredentials

  constructor(credentials: MikroTikCredentials) {
    this.credentials = credentials
  }

  private async loadRouterOSAPI(): Promise<void> {
    if (!RouterOSAPI) {
      try {
        // Dynamic import to avoid build-time issues
        const routerosClient = await import('routeros-client')
        RouterOSAPI = routerosClient.RouterOSAPI
      } catch (error) {
        throw new Error(`Failed to load RouterOS API: ${error}`)
      }
    }
  }

  async connect(): Promise<void> {
    try {
      await this.loadRouterOSAPI()
      
      this.connection = new RouterOSAPI({
        host: this.credentials.host,
        port: this.credentials.port,
        user: this.credentials.username,
        password: this.credentials.password,
        timeout: 5000,
      })

      await this.connection.connect()
    } catch (error) {
      throw new Error(`Failed to connect to MikroTik: ${error}`)
    }
  }

  async disconnect(): Promise<void> {
    if (this.connection) {
      this.connection.close()
      this.connection = null
    }
  }

  private async ensureConnected(): Promise<void> {
    if (!this.connection || !this.connection.connected) {
      await this.connect()
    }
  }

  async getPPPoESecrets(): Promise<PPPoESecret[]> {
    await this.ensureConnected()
    
    try {
      const result = await this.connection!.writeCmd('/ppp/secret/print')
      return result.map((item: any) => ({
        id: item['.id'],
        name: item.name,
        password: item.password,
        service: item.service,
        profile: item.profile,
        callerId: item['caller-id'],
        disabled: item.disabled === 'true',
        comment: item.comment || '',
      }))
    } catch (error) {
      throw new Error(`Failed to fetch PPPoE secrets: ${error}`)
    }
  }

  async addPPPoESecret(secret: Omit<PPPoESecret, 'id'>): Promise<string> {
    await this.ensureConnected()
    
    try {
      const result = await this.connection!.writeCmd('/ppp/secret/add', [
        `=name=${secret.name}`,
        `=password=${secret.password}`,
        `=service=${secret.service}`,
        `=profile=${secret.profile}`,
        `=caller-id=${secret.callerId}`,
        `=disabled=${secret.disabled}`,
        `=comment=${secret.comment}`,
      ])
      
      return result[0]['ret']
    } catch (error) {
      throw new Error(`Failed to add PPPoE secret: ${error}`)
    }
  }

  async updatePPPoESecret(id: string, updates: Partial<PPPoESecret>): Promise<void> {
    await this.ensureConnected()
    
    try {
      const params = [`.id=${id}`]
      
      if (updates.name !== undefined) params.push(`=name=${updates.name}`)
      if (updates.password !== undefined) params.push(`=password=${updates.password}`)
      if (updates.service !== undefined) params.push(`=service=${updates.service}`)
      if (updates.profile !== undefined) params.push(`=profile=${updates.profile}`)
      if (updates.callerId !== undefined) params.push(`=caller-id=${updates.callerId}`)
      if (updates.disabled !== undefined) params.push(`=disabled=${updates.disabled}`)
      if (updates.comment !== undefined) params.push(`=comment=${updates.comment}`)
      
      await this.connection!.writeCmd('/ppp/secret/set', params)
    } catch (error) {
      throw new Error(`Failed to update PPPoE secret: ${error}`)
    }
  }

  async removePPPoESecret(id: string): Promise<void> {
    await this.ensureConnected()
    
    try {
      await this.connection!.writeCmd('/ppp/secret/remove', [`.id=${id}`])
    } catch (error) {
      throw new Error(`Failed to remove PPPoE secret: ${error}`)
    }
  }

  async enablePPPoESecret(id: string): Promise<void> {
    await this.updatePPPoESecret(id, { disabled: false })
  }

  async disablePPPoESecret(id: string): Promise<void> {
    await this.updatePPPoESecret(id, { disabled: true })
  }

  async getActiveSessions(): Promise<ActiveSession[]> {
    await this.ensureConnected()
    
    try {
      const result = await this.connection!.writeCmd('/ppp/active/print')
      return result.map((item: any) => ({
        id: item['.id'],
        name: item.name,
        address: item.address,
        callerId: item['caller-id'],
        uptime: item.uptime,
        encoding: item.encoding,
        sessionIdleTimeout: item['session-idle-timeout'],
        bytesIn: parseInt(item['bytes-in']) || 0,
        bytesOut: parseInt(item['bytes-out']) || 0,
        packetsIn: parseInt(item['packets-in']) || 0,
        packetsOut: parseInt(item['packets-out']) || 0,
      }))
    } catch (error) {
      throw new Error(`Failed to fetch active sessions: ${error}`)
    }
  }

  async getProfiles(): Promise<any[]> {
    await this.ensureConnected()
    
    try {
      const result = await this.connection!.writeCmd('/ppp/profile/print')
      return result
    } catch (error) {
      throw new Error(`Failed to fetch profiles: ${error}`)
    }
  }

  async addProfile(name: string, rateLimit: string): Promise<void> {
    await this.ensureConnected()
    
    try {
      await this.connection!.writeCmd('/ppp/profile/add', [
        `=name=${name}`,
        `=rate-limit=${rateLimit}`,
      ])
    } catch (error) {
      throw new Error(`Failed to add profile: ${error}`)
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), 10000) // 10 second timeout
      })
      
      const connectionPromise = this.connect()
      
      await Promise.race([connectionPromise, timeoutPromise])
      await this.disconnect()
      return true
    } catch (error) {
      console.log('Connection test failed:', error)
      return false
    }
  }
}

export class MikroTikSync {
  static async syncCustomers(routerId: string): Promise<{ success: boolean; message: string; synced?: number }> {
    const router = await db.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return { success: false, message: 'Router not found' }
    }

    const api = new MikroTikAPI({
      host: router.host,
      port: router.port,
      username: router.username,
      password: router.password,
    })

    try {
      await api.connect()
      const secrets = await api.getPPPoESecrets()
      let syncedCount = 0

      for (const secret of secrets) {
        // Check if customer already exists
        const existingCustomer = await db.customer.findUnique({
          where: { username: secret.name },
        })

        if (!existingCustomer) {
          // Create new customer
          const user = await db.user.create({
            data: {
              email: `${secret.name}@isp.local`,
              name: secret.name,
              password: secret.password,
              role: 'CUSTOMER',
            },
          })

          await db.customer.create({
            data: {
              userId: user.id,
              username: secret.name,
              routerId: routerId,
              status: secret.disabled ? 'SUSPENDED' : 'ACTIVE',
            },
          })

          syncedCount++
        } else {
          // Update existing customer status to match MikroTik
          if (existingCustomer.status !== (secret.disabled ? 'SUSPENDED' : 'ACTIVE')) {
            await db.customer.update({
              where: { id: existingCustomer.id },
              data: { status: secret.disabled ? 'SUSPENDED' : 'ACTIVE' },
            })
          }
        }
      }

      // Update router last sync time
      await db.router.update({
        where: { id: routerId },
        data: { lastSync: new Date() },
      })

      return { 
        success: true, 
        message: `Synced ${syncedCount} new customers from ${secrets.length} PPPoE secrets`,
        synced: syncedCount
      }
    } catch (error) {
      console.error('Error syncing customers:', error)
      return { success: false, message: `Error syncing customers: ${error}` }
    } finally {
      await api.disconnect()
    }
  }

  static async syncActiveSessions(routerId: string): Promise<{ success: boolean; message: string; synced?: number }> {
    const router = await db.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return { success: false, message: 'Router not found' }
    }

    const api = new MikroTikAPI({
      host: router.host,
      port: router.port,
      username: router.username,
      password: router.password,
    })

    try {
      await api.connect()
      const sessions = await api.getActiveSessions()
      let syncedCount = 0

      // Mark all existing sessions as inactive
      await db.session.updateMany({
        where: { routerId, isActive: true },
        data: { isActive: false, endedAt: new Date() },
      })

      // Create or update active sessions
      for (const session of sessions) {
        const customer = await db.customer.findUnique({
          where: { username: session.name },
        })

        if (customer) {
          const uptimeSeconds = this.parseUptime(session.uptime)
          
          // Check if session already exists
          const existingSession = await db.session.findFirst({
            where: { sessionId: session.id }
          })
          
          if (existingSession) {
            // Update existing session
            await db.session.update({
              where: { id: existingSession.id },
              data: {
                sessionId: session.id,
                ipAddress: session.address,
                macAddress: session.callerId,
                uptime: uptimeSeconds,
                downloadBytes: BigInt(session.bytesIn),
                uploadBytes: BigInt(session.bytesOut),
                isActive: true,
                endedAt: null,
              },
            })
          } else {
            // Create new session
            await db.session.create({
              data: {
                customerId: customer.id,
                routerId,
                sessionId: session.id,
                ipAddress: session.address,
                macAddress: session.callerId,
                uptime: uptimeSeconds,
                downloadBytes: BigInt(session.bytesIn),
                uploadBytes: BigInt(session.bytesOut),
                isActive: true,
              },
            })
          }

          syncedCount++
        }
      }

      // Update router last sync time
      await db.router.update({
        where: { id: routerId },
        data: { lastSync: new Date() },
      })

      return { 
        success: true, 
        message: `Synced ${syncedCount} active sessions`,
        synced: syncedCount
      }
    } catch (error) {
      console.error('Error syncing active sessions:', error)
      return { success: false, message: `Error syncing active sessions: ${error}` }
    } finally {
      await api.disconnect()
    }
  }

  static async reconcileRouter(routerId: string): Promise<{ success: boolean; message: string; changes?: any }> {
    const router = await db.router.findUnique({
      where: { id: routerId },
    })

    if (!router) {
      return { success: false, message: 'Router not found' }
    }

    const api = new MikroTikAPI({
      host: router.host,
      port: router.port,
      username: router.username,
      password: router.password,
    })

    try {
      await api.connect()
      
      const [mikrotikSecrets, mikrotikSessions] = await Promise.all([
        api.getPPPoESecrets(),
        api.getActiveSessions()
      ])

      const [dbCustomers, dbSessions] = await Promise.all([
        db.customer.findMany({ where: { routerId } }),
        db.session.findMany({ where: { routerId, isActive: true } })
      ])

      const changes = {
        customersAdded: 0,
        customersRemoved: 0,
        customersUpdated: 0,
        sessionsAdded: 0,
        sessionsRemoved: 0,
        sessionsUpdated: 0
      }

      // Reconcile customers
      const mikrotikUsernames = new Set(mikrotikSecrets.map(s => s.name))
      const dbUsernames = new Set(dbCustomers.map(c => c.username))

      // Find customers in MikroTik but not in DB
      for (const secret of mikrotikSecrets) {
        if (!dbUsernames.has(secret.name)) {
          // Create new customer
          const user = await db.user.create({
            data: {
              email: `${secret.name}@isp.local`,
              name: secret.name,
              password: secret.password,
              role: 'CUSTOMER',
            },
          })

          await db.customer.create({
            data: {
              userId: user.id,
              username: secret.name,
              routerId: routerId,
              status: secret.disabled ? 'SUSPENDED' : 'ACTIVE',
            },
          })

          changes.customersAdded++
        }
      }

      // Find customers in DB but not in MikroTik
      for (const customer of dbCustomers) {
        if (!mikrotikUsernames.has(customer.username)) {
          // Mark customer as disabled (or remove based on business logic)
          await db.customer.update({
            where: { id: customer.id },
            data: { status: 'DISABLED' },
          })
          changes.customersRemoved++
        } else {
          // Update customer status to match MikroTik
          const mikrotikSecret = mikrotikSecrets.find(s => s.name === customer.username)
          if (mikrotikSecret && customer.status !== (mikrotikSecret.disabled ? 'SUSPENDED' : 'ACTIVE')) {
            await db.customer.update({
              where: { id: customer.id },
              data: { status: mikrotikSecret.disabled ? 'SUSPENDED' : 'ACTIVE' },
            })
            changes.customersUpdated++
          }
        }
      }

      // Reconcile sessions
      const mikrotikSessionIds = new Set(mikrotikSessions.map(s => s.id))
      const dbSessionIds = new Set(dbSessions.map(s => s.sessionId))

      // Mark all existing sessions as inactive
      await db.session.updateMany({
        where: { routerId, isActive: true },
        data: { isActive: false, endedAt: new Date() },
      })

      // Create active sessions from MikroTik
      for (const session of mikrotikSessions) {
        const customer = await db.customer.findUnique({
          where: { username: session.name },
        })

        if (customer) {
          const uptimeSeconds = this.parseUptime(session.uptime)
          
          // Check if session already exists
          const existingSession = await db.session.findFirst({
            where: { sessionId: session.id }
          })
          
          if (existingSession) {
            // Update existing session
            await db.session.update({
              where: { id: existingSession.id },
              data: {
                sessionId: session.id,
                ipAddress: session.address,
                macAddress: session.callerId,
                uptime: uptimeSeconds,
                downloadBytes: BigInt(session.bytesIn),
                uploadBytes: BigInt(session.bytesOut),
                isActive: true,
                endedAt: null,
              },
            })
          } else {
            // Create new session
            await db.session.create({
              data: {
                customerId: customer.id,
                routerId,
                sessionId: session.id,
                ipAddress: session.address,
                macAddress: session.callerId,
                uptime: uptimeSeconds,
                downloadBytes: BigInt(session.bytesIn),
                uploadBytes: BigInt(session.bytesOut),
                isActive: true,
              },
            })
          }

          changes.sessionsAdded++
        }
      }

      // Update router last sync time
      await db.router.update({
        where: { id: routerId },
        data: { lastSync: new Date() },
      })

      return { 
        success: true, 
        message: `Reconciliation completed. Changes: ${JSON.stringify(changes)}`,
        changes
      }
    } catch (error) {
      console.error('Error reconciling router:', error)
      return { success: false, message: `Error reconciling router: ${error}` }
    } finally {
      await api.disconnect()
    }
  }

  static async getSyncStatus(routerId?: string): Promise<any> {
    if (routerId) {
      const router = await db.router.findUnique({
        where: { id: routerId },
        include: {
          _count: {
            select: { customers: true, sessions: true }
          }
        }
      })

      if (!router) {
        return { success: false, message: 'Router not found' }
      }

      return {
        success: true,
        router: {
          id: router.id,
          name: router.name,
          lastSync: router.lastSync,
          isActive: router.isActive,
          customers: router._count.customers,
          activeSessions: router._count.sessions
        }
      }
    } else {
      const routers = await db.router.findMany({
        include: {
          _count: {
            select: { customers: true, sessions: true }
          }
        },
        orderBy: { lastSync: 'desc' }
      })

      return {
        success: true,
        routers: routers.map(router => ({
          id: router.id,
          name: router.name,
          lastSync: router.lastSync,
          isActive: router.isActive,
          customers: router._count.customers,
          activeSessions: router._count.sessions
        }))
      }
    }
  }

  static async fullSync(): Promise<{ success: boolean; message: string; results?: any[] }> {
    const routers = await db.router.findMany({
      where: { isActive: true }
    })

    const results = []

    for (const router of routers) {
      try {
        const result = await this.reconcileRouter(router.id)
        results.push({
          routerId: router.id,
          routerName: router.name,
          ...result
        })
      } catch (error) {
        results.push({
          routerId: router.id,
          routerName: router.name,
          success: false,
          message: `Sync failed: ${error}`
        })
      }
    }

    return {
      success: true,
      message: `Full sync completed for ${routers.length} routers`,
      results
    }
  }

  private static parseUptime(uptime: string): number {
    const parts = uptime.split('s')[0].split(/h|m|s/)
    let seconds = 0
    
    if (parts.length >= 3) {
      seconds += parseInt(parts[0] || '0') * 3600 // hours
      seconds += parseInt(parts[1] || '0') * 60   // minutes
      seconds += parseInt(parts[2] || '0')       // seconds
    }
    
    return seconds
  }
}