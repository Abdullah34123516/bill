import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { invoiceId, amount, method, transactionId } = await request.json()

    if (!invoiceId || !amount || !method) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get the invoice
    const invoice = await db.invoice.findUnique({
      where: { id: invoiceId },
      include: { customer: true }
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    // Check if user can access this invoice
    if (session.user.role === 'CUSTOMER' && invoice.customerId !== session.user.customerId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if invoice is already paid
    if (invoice.status === 'PAID') {
      return NextResponse.json({ error: 'Invoice already paid' }, { status: 400 })
    }

    // Create payment
    const payment = await db.payment.create({
      data: {
        invoiceId,
        amount: parseFloat(amount),
        method,
        transactionId,
        status: 'COMPLETED',
      }
    })

    // Update invoice status
    await db.invoice.update({
      where: { id: invoiceId },
      data: {
        status: 'PAID',
        paidDate: new Date(),
      }
    })

    // If customer was suspended, reactivate them
    if (invoice.customer.status === 'SUSPENDED') {
      await db.customer.update({
        where: { id: invoice.customerId },
        data: { status: 'ACTIVE' }
      })
    }

    return NextResponse.json(payment)
  } catch (error) {
    console.error('Error processing payment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}