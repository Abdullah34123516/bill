import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const plans = await db.plan.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: { customers: true }
        }
      },
      orderBy: { price: 'asc' }
    })

    return NextResponse.json(plans)
  } catch (error) {
    console.error('Error fetching plans:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, description, price, billingCycle, downloadSpeed, uploadSpeed, dataLimit } = await request.json()

    if (!name || !price || !downloadSpeed || !uploadSpeed) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const plan = await db.plan.create({
      data: {
        name,
        description,
        price: parseFloat(price),
        billingCycle,
        downloadSpeed: parseInt(downloadSpeed),
        uploadSpeed: parseInt(uploadSpeed),
        dataLimit: dataLimit ? parseInt(dataLimit) : null,
      }
    })

    return NextResponse.json(plan)
  } catch (error) {
    console.error('Error creating plan:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}