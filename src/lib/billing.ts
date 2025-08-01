import { db } from '@/lib/db'
import { MikroTikAPI } from '@/lib/mikrotik'

export class BillingService {
  static async generateMonthlyInvoices() {
    try {
      // Get all active customers with plans
      const customers = await db.customer.findMany({
        where: {
          status: 'ACTIVE',
          plan: {
            isActive: true,
            billingCycle: 'MONTHLY'
          }
        },
        include: {
          plan: true,
          user: true
        }
      })

      const today = new Date()
      const currentMonth = today.getMonth()
      const currentYear = today.getFullYear()

      for (const customer of customers) {
        // Check if invoice already exists for this month
        const existingInvoice = await db.invoice.findFirst({
          where: {
            customerId: customer.id,
            createdAt: {
              gte: new Date(currentYear, currentMonth, 1),
              lt: new Date(currentYear, currentMonth + 1, 1)
            }
          }
        })

        if (!existingInvoice) {
          // Generate due date (15 days from now)
          const dueDate = new Date()
          dueDate.setDate(dueDate.getDate() + 15)

          // Generate invoice number
          const invoiceCount = await db.invoice.count()
          const invoiceNo = `INV-${String(invoiceCount + 1).padStart(6, '0')}`

          await db.invoice.create({
            data: {
              invoiceNo,
              customerId: customer.id,
              amount: customer.plan!.price,
              dueDate,
            }
          })

          console.log(`Generated invoice ${invoiceNo} for ${customer.username}`)
        }
      }

      return { success: true, message: `Processed ${customers.length} customers for monthly invoicing` }
    } catch (error) {
      console.error('Error generating monthly invoices:', error)
      return { success: false, error: 'Failed to generate monthly invoices' }
    }
  }

  static async checkOverdueInvoices() {
    try {
      const today = new Date()
      
      // Find all overdue invoices
      const overdueInvoices = await db.invoice.findMany({
        where: {
          status: 'PENDING',
          dueDate: {
            lt: today
          },
          customer: {
            status: 'ACTIVE'
          }
        },
        include: {
          customer: {
            include: {
              router: true
            }
          }
        }
      })

      let suspendedCount = 0

      for (const invoice of overdueInvoices) {
        // Suspend customer if invoice is overdue by more than 7 days
        const overdueDays = Math.floor((today.getTime() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24))
        
        if (overdueDays > 7) {
          // Update customer status
          await db.customer.update({
            where: { id: invoice.customerId },
            data: { status: 'SUSPENDED' }
          })

          // Disable PPPoE secret on MikroTik
          if (invoice.customer.router) {
            try {
              const api = new MikroTikAPI({
                host: invoice.customer.router.host,
                port: invoice.customer.router.port,
                username: invoice.customer.router.username,
                password: invoice.customer.router.password,
              })

              // Get PPPoE secrets to find the one for this customer
              const secrets = await api.getPPPoESecrets()
              const secret = secrets.find(s => s.name === invoice.customer.username)

              if (secret && !secret.disabled) {
                await api.disablePPPoESecret(secret.id)
                console.log(`Disabled PPPoE secret for overdue customer: ${invoice.customer.username}`)
              }
            } catch (mikrotikError) {
              console.error(`Error disabling PPPoE secret for ${invoice.customer.username}:`, mikrotikError)
            }
          }

          // Update invoice status
          await db.invoice.update({
            where: { id: invoice.id },
            data: { status: 'OVERDUE' }
          })

          suspendedCount++
        }
      }

      return { 
        success: true, 
        message: `Found ${overdueInvoices.length} overdue invoices, suspended ${suspendedCount} customers` 
      }
    } catch (error) {
      console.error('Error checking overdue invoices:', error)
      return { success: false, error: 'Failed to check overdue invoices' }
    }
  }

  static async getBillingReport(startDate?: Date, endDate?: Date) {
    try {
      const start = startDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      const end = endDate || new Date()

      const [invoices, payments, customers] = await Promise.all([
        db.invoice.findMany({
          where: {
            createdAt: {
              gte: start,
              lte: end
            }
          },
          include: {
            customer: {
              include: {
                user: true
              }
            },
            payments: true
          }
        }),
        db.payment.findMany({
          where: {
            createdAt: {
              gte: start,
              lte: end
            }
          },
          include: {
            invoice: {
              include: {
                customer: {
                  include: {
                    user: true
                  }
                }
              }
            }
          }
        }),
        db.customer.findMany({
          where: {
            createdAt: {
              lte: end
            }
          },
          include: {
            plan: true,
            invoices: {
              where: {
                createdAt: {
                  gte: start,
                  lte: end
                }
              }
            }
          }
        })
      ])

      // Calculate statistics
      const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.amount, 0)
      const totalCollected = payments.reduce((sum, pay) => sum + pay.amount, 0)
      const outstandingInvoices = invoices.filter(inv => inv.status === 'PENDING' || inv.status === 'OVERDUE')
      const outstandingAmount = outstandingInvoices.reduce((sum, inv) => sum + inv.amount, 0)

      const revenueByPlan = customers.reduce((acc, customer) => {
        if (customer.plan) {
          const planName = customer.plan.name
          const customerInvoices = customer.invoices
          const planRevenue = customerInvoices.reduce((sum, inv) => sum + inv.amount, 0)
          
          if (!acc[planName]) {
            acc[planName] = { revenue: 0, customers: 0 }
          }
          acc[planName].revenue += planRevenue
          acc[planName].customers += 1
        }
        return acc
      }, {} as Record<string, { revenue: number; customers: number }>)

      const paymentMethods = payments.reduce((acc, payment) => {
        const method = payment.method
        if (!acc[method]) {
          acc[method] = 0
        }
        acc[method] += payment.amount
        return acc
      }, {} as Record<string, number>)

      return {
        period: {
          start,
          end
        },
        summary: {
          totalInvoiced,
          totalCollected,
          outstandingAmount,
          totalCustomers: customers.length,
          activeCustomers: customers.filter(c => c.status === 'ACTIVE').length,
          suspendedCustomers: customers.filter(c => c.status === 'SUSPENDED').length
        },
        revenueByPlan,
        paymentMethods,
        invoices: invoices.map(inv => ({
          id: inv.id,
          invoiceNo: inv.invoiceNo,
          amount: inv.amount,
          status: inv.status,
          dueDate: inv.dueDate,
          paidDate: inv.paidDate,
          customer: {
            username: inv.customer.username,
            name: inv.customer.user.name || inv.customer.user.email
          }
        })),
        payments: payments.map(pay => ({
          id: pay.id,
          amount: pay.amount,
          method: pay.method,
          status: pay.status,
          createdAt: pay.createdAt,
          invoice: {
            invoiceNo: pay.invoice.invoiceNo,
            customer: {
              username: pay.invoice.customer.username,
              name: pay.invoice.customer.user.name || pay.invoice.customer.user.email
            }
          }
        }))
      }
    } catch (error) {
      console.error('Error generating billing report:', error)
      return { success: false, error: 'Failed to generate billing report' }
    }
  }

  static async createInvoice(customerId: string, amount: number, dueDate?: Date) {
    try {
      const customer = await db.customer.findUnique({
        where: { id: customerId },
        include: { user: true }
      })

      if (!customer) {
        throw new Error('Customer not found')
      }

      // Generate invoice number
      const invoiceCount = await db.invoice.count()
      const invoiceNo = `INV-${String(invoiceCount + 1).padStart(6, '0')}`

      const invoice = await db.invoice.create({
        data: {
          invoiceNo,
          customerId,
          amount,
          dueDate: dueDate || new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
        },
        include: {
          customer: {
            include: {
              user: true
            }
          }
        }
      })

      return invoice
    } catch (error) {
      console.error('Error creating invoice:', error)
      throw error
    }
  }
}