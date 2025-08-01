import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { MikroTikSync } from '@/lib/mikrotik'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const routerId = searchParams.get('routerId')
    const sync = searchParams.get('sync') === 'true'

    // If sync is requested, sync active sessions from MikroTik
    if (sync && session.user.role === 'ISP_OWNER' && routerId) {
      try {
        await MikroTikSync.syncActiveSessions(routerId)
      } catch (syncError) {
        console.error('Error syncing sessions:', syncError)
        // Don't fail the request if sync fails
      }
    }

    let sessions

    if (session.user.role === 'ISP_OWNER') {
      // ISP owners can see all sessions or filter by router
      sessions = await db.session.findMany({
        where: { 
          isActive: true,
          ...(routerId && { routerId })
        },
        include: {
          customer: {
            include: {
              user: {
                select: { email: true, name: true }
              },
              plan: {
                select: { name: true, downloadSpeed: true, uploadSpeed: true }
              }
            }
          },
          router: {
            select: { name: true }
          }
        },
        orderBy: { startedAt: 'desc' }
      })
    } else {
      // Customers can only see their own sessions
      sessions = await db.session.findMany({
        where: { 
          customerId: session.user.customerId,
          isActive: true
        },
        include: {
          customer: {
            include: {
              plan: {
                select: { name: true, downloadSpeed: true, uploadSpeed: true }
              }
            }
          },
          router: {
            select: { name: true }
          }
        },
        orderBy: { startedAt: 'desc' }
      })
    }

    return NextResponse.json(sessions)
  } catch (error) {
    console.error('Error fetching sessions:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}