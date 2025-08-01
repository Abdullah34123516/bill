import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { MikroTikAPI, MikroTikSync } from '@/lib/mikrotik'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const routers = await db.router.findMany({
      where: { ownerId: session.user.id },
      include: {
        _count: {
          select: { customers: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(routers)
  } catch (error) {
    console.error('Error fetching routers:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, host, port, username, password, skipConnectionTest = false } = await request.json()

    if (!name || !host || !username || !password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Test connection to MikroTik (optional)
    let isConnected = true
    if (!skipConnectionTest) {
      try {
        const api = new MikroTikAPI({
          host,
          port: port || 8728,
          username,
          password,
        })

        isConnected = await api.testConnection()
        if (!isConnected) {
          return NextResponse.json({ 
            error: 'Failed to connect to MikroTik router. You can skip connection test by checking "Skip Connection Test" option.',
            canSkip: true 
          }, { status: 400 })
        }
      } catch (error) {
        console.error('Connection test error:', error)
        return NextResponse.json({ 
          error: 'Connection test failed. You can skip connection test by checking "Skip Connection Test" option.',
          canSkip: true 
        }, { status: 400 })
      }
    }

    // Create router in database
    const router = await db.router.create({
      data: {
        name,
        host,
        port: port || 8728,
        username,
        password,
        ownerId: session.user.id,
        isActive: !skipConnectionTest, // Mark as inactive if connection test was skipped
      },
    })

    // Sync existing PPPoE users (only if connection test passed)
    if (isConnected) {
      try {
        await MikroTikSync.syncCustomers(router.id)
      } catch (syncError) {
        console.error('Error syncing customers:', syncError)
        // Don't fail the router creation if sync fails
      }
    }

    return NextResponse.json({
      ...router,
      connectionSkipped: skipConnectionTest,
      message: skipConnectionTest ? 
        'Router added successfully. Connection test was skipped. Please test connection manually.' : 
        'Router added and connected successfully.'
    })
  } catch (error) {
    console.error('Error creating router:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}