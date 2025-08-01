import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const customerId = searchParams.get('customerId')

    let invoices

    if (session.user.role === 'ISP_OWNER') {
      invoices = await db.invoice.findMany({
        where: customerId ? { customerId } : {},
        include: {
          customer: {
            include: {
              user: {
                select: { email: true, name: true }
              }
            }
          },
          payments: true
        },
        orderBy: { createdAt: 'desc' }
      })
    } else {
      // Customers can only see their own invoices
      invoices = await db.invoice.findMany({
        where: { customerId: session.user.customerId },
        include: {
          payments: true
        },
        orderBy: { createdAt: 'desc' }
      })
    }

    return NextResponse.json(invoices)
  } catch (error) {
    console.error('Error fetching invoices:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ISP_OWNER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { customerId, amount, dueDate } = await request.json()

    if (!customerId || !amount || !dueDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Generate invoice number
    const invoiceCount = await db.invoice.count()
    const invoiceNo = `INV-${String(invoiceCount + 1).padStart(6, '0')}`

    const invoice = await db.invoice.create({
      data: {
        invoiceNo,
        customerId,
        amount: parseFloat(amount),
        dueDate: new Date(dueDate),
      },
      include: {
        customer: {
          include: {
            user: {
              select: { email: true, name: true }
            }
          }
        }
      }
    })

    return NextResponse.json(invoice)
  } catch (error) {
    console.error('Error creating invoice:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}