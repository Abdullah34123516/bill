import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { MikroTikAPI } from '@/lib/mikrotik'
import bcrypt from 'bcryptjs'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let customers

    if (session.user.role === 'ISP_OWNER') {
      customers = await db.customer.findMany({
        include: {
          user: {
            select: { email: true, name: true }
          },
          plan: true,
          router: {
            select: { name: true }
          },
          _count: {
            select: { invoices: true, sessions: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
    } else {
      // Customer can only see their own data
      customers = await db.customer.findMany({
        where: { userId: session.user.id },
        include: {
          user: {
            select: { email: true, name: true }
          },
          plan: true,
          router: {
            select: { name: true }
          },
          _count: {
            select: { invoices: true, sessions: true }
          }
        }
      })
    }

    return NextResponse.json(customers)
  } catch (error) {
    console.error('Error fetching customers:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { email, name, username, password, phone, address, routerId, planId } = await request.json()

    if (!email || !username || !password || !routerId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check if username already exists
    const existingCustomer = await db.customer.findUnique({
      where: { username }
    })

    if (existingCustomer) {
      return NextResponse.json({ error: 'Username already exists' }, { status: 400 })
    }

    // Check if email already exists
    const existingUser = await db.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Get router details
    const router = await db.router.findUnique({
      where: { id: routerId }
    })

    if (!router) {
      return NextResponse.json({ error: 'Router not found' }, { status: 404 })
    }

    // Create user
    const user = await db.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role: 'CUSTOMER',
      }
    })

    // Create customer
    const customer = await db.customer.create({
      data: {
        userId: user.id,
        username,
        phone,
        address,
        routerId,
        planId,
      },
      include: {
        user: {
          select: { email: true, name: true }
        },
        plan: true,
        router: {
          select: { name: true }
        }
      }
    })

    // Create PPPoE secret on MikroTik
    try {
      const api = new MikroTikAPI({
        host: router.host,
        port: router.port,
        username: router.username,
        password: router.password,
      })

      const profile = planId ? (await db.plan.findUnique({ where: { id: planId } }))?.name || 'default' : 'default'
      
      await api.addPPPoESecret({
        name: username,
        password,
        service: 'pppoe',
        profile,
        callerId: '',
        disabled: false,
        comment: `Created by ISP Management System`,
      })
    } catch (mikrotikError) {
      console.error('Error creating PPPoE secret:', mikrotikError)
      // Don't fail customer creation if MikroTik operation fails
    }

    return NextResponse.json(customer)
  } catch (error) {
    console.error('Error creating customer:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}