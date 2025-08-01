import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const routerId = params.id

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

    // Check if router has associated customers
    const customerCount = await db.customer.count({
      where: { routerId }
    })

    if (customerCount > 0) {
      return NextResponse.json({ 
        error: `Cannot delete router. It has ${customerCount} associated customers. Please move or delete customers first.` 
      }, { status: 400 })
    }

    // Delete the router
    await db.router.delete({
      where: { id: routerId }
    })

    return NextResponse.json({ 
      message: 'Router deleted successfully',
      routerId 
    })
  } catch (error) {
    console.error('Error deleting router:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const routerId = params.id
    const { name, host, port, username, password, isActive } = await request.json()

    // Check if router exists and belongs to the current user
    const existingRouter = await db.router.findFirst({
      where: { 
        id: routerId,
        ownerId: session.user.id 
      }
    })

    if (!existingRouter) {
      return NextResponse.json({ error: 'Router not found' }, { status: 404 })
    }

    // Test connection if credentials are being updated
    if (host || username || password) {
      const api = new (await import('@/lib/mikrotik')).MikroTikAPI({
        host: host || existingRouter.host,
        port: port || existingRouter.port,
        username: username || existingRouter.username,
        password: password || existingRouter.password,
      })

      const isConnected = await api.testConnection()
      if (!isConnected) {
        return NextResponse.json({ error: 'Failed to connect to MikroTik router with new credentials' }, { status: 400 })
      }
    }

    // Update router
    const updatedRouter = await db.router.update({
      where: { id: routerId },
      data: {
        ...(name && { name }),
        ...(host && { host }),
        ...(port && { port }),
        ...(username && { username }),
        ...(password && { password }),
        ...(isActive !== undefined && { isActive }),
      }
    })

    return NextResponse.json(updatedRouter)
  } catch (error) {
    console.error('Error updating router:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}