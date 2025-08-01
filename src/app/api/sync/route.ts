import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { MikroTikSync } from '@/lib/mikrotik'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { action, routerId } = await request.json()

    if (!action) {
      return NextResponse.json({ error: 'Action is required' }, { status: 400 })
    }

    let result

    switch (action) {
      case 'sync-customers':
        if (!routerId) {
          return NextResponse.json({ error: 'Router ID is required for customer sync' }, { status: 400 })
        }
        result = await MikroTikSync.syncCustomers(routerId)
        break
      
      case 'sync-sessions':
        if (!routerId) {
          return NextResponse.json({ error: 'Router ID is required for session sync' }, { status: 400 })
        }
        result = await MikroTikSync.syncActiveSessions(routerId)
        break
      
      case 'reconcile-router':
        if (!routerId) {
          return NextResponse.json({ error: 'Router ID is required for reconciliation' }, { status: 400 })
        }
        result = await MikroTikSync.reconcileRouter(routerId)
        break
      
      case 'full-sync':
        result = await MikroTikSync.fullSync()
        break
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error in sync operations:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const routerId = searchParams.get('routerId')

    const status = await MikroTikSync.getSyncStatus(routerId || undefined)

    if (!status.success) {
      return NextResponse.json({ error: status.message }, { status: 404 })
    }

    return NextResponse.json(status)
  } catch (error) {
    console.error('Error fetching sync status:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}