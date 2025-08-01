import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { MikroTikSync } from '@/lib/mikrotik'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const routerId = params.id
    const { action } = await request.json()

    // Check if router exists and belongs to the current user
    const router = await db.router.findFirst({
      where: { 
        id: routerId,
        ownerId: session.user.id 
      }
    })

    if (!router) {
      return NextResponse.json({ error: 'Router not found' }, { status: 404 })
    }

    if (!router.isActive) {
      return NextResponse.json({ error: 'Router is not active' }, { status: 400 })
    }

    let result

    switch (action) {
      case 'sync-customers':
        result = await MikroTikSync.syncCustomers(routerId)
        break
      
      case 'sync-sessions':
        result = await MikroTikSync.syncActiveSessions(routerId)
        break
      
      case 'reconcile-router':
        result = await MikroTikSync.reconcileRouter(routerId)
        break
      
      default:
        return NextResponse.json({ error: 'Invalid sync action' }, { status: 400 })
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error syncing router:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}