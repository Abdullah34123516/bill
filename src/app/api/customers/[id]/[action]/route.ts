import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { MikroTikAPI } from '@/lib/mikrotik'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; action: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const customerId = params.id
    const action = params.action

    if (!['suspend', 'activate'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const customer = await db.customer.findUnique({
      where: { id: customerId },
      include: { router: true }
    })

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
    }

    // Update customer status
    const newStatus = action === 'suspend' ? 'SUSPENDED' : 'ACTIVE'
    
    await db.customer.update({
      where: { id: customerId },
      data: { status: newStatus }
    })

    // Update PPPoE secret on MikroTik
    if (customer.router) {
      try {
        const api = new MikroTikAPI({
          host: customer.router.host,
          port: customer.router.port,
          username: customer.router.username,
          password: customer.router.password,
        })

        // Get PPPoE secrets to find the one for this customer
        const secrets = await api.getPPPoESecrets()
        const secret = secrets.find(s => s.name === customer.username)

        if (secret) {
          if (action === 'suspend') {
            await api.disablePPPoESecret(secret.id)
          } else {
            await api.enablePPPoESecret(secret.id)
          }
        }
      } catch (mikrotikError) {
        console.error('Error updating PPPoE secret:', mikrotikError)
        // Don't fail the request if MikroTik operation fails
      }
    }

    return NextResponse.json({ message: `Customer ${action}d successfully` })
  } catch (error) {
    console.error(`Error ${params.action}ing customer:`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}