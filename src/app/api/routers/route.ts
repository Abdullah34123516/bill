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

    const { name, host, port, username, password } = await request.json()

    if (!name || !host || !username || !password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Test connection to MikroTik
    const api = new MikroTikAPI({
      host,
      port: port || 8728,
      username,
      password,
    })

    const isConnected = await api.testConnection()
    if (!isConnected) {
      return NextResponse.json({ error: 'Failed to connect to MikroTik router' }, { status: 400 })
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
      },
    })

    // Sync existing PPPoE users
    try {
      await MikroTikSync.syncCustomers(router.id)
    } catch (syncError) {
      console.error('Error syncing customers:', syncError)
      // Don't fail the router creation if sync fails
    }

    return NextResponse.json(router)
  } catch (error) {
    console.error('Error creating router:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}