"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { FileText, DollarSign, CreditCard, Loader2, AlertTriangle } from "lucide-react"

interface Invoice {
  id: string
  invoiceNo: string
  amount: number
  status: "PENDING" | "PAID" | "OVERDUE" | "CANCELLED"
  dueDate: string
  paidDate?: string
  createdAt: string
  payments: Payment[]
}

interface Payment {
  id: string
  amount: number
  method: string
  transactionId?: string
  status: string
  createdAt: string
}

interface CustomerInvoicesProps {
  customerId: string
}

export function CustomerInvoices({ customerId }: CustomerInvoicesProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  useEffect(() => {
    fetchInvoices()
  }, [customerId])

  const fetchInvoices = async () => {
    try {
      const response = await fetch(`/api/invoices?customerId=${customerId}`)
      if (response.ok) {
        const data = await response.json()
        setInvoices(data)
      }
    } catch (error) {
      console.error("Error fetching invoices:", error)
    } finally {
      setLoading(false)
    }
  }

  const handlePayment = async (invoiceId: string) => {
    setPaymentLoading(invoiceId)
    setPaymentError(null)

    try {
      const response = await fetch(`/api/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          amount: selectedInvoice?.amount,
          method: "MOBILE_MONEY",
          transactionId: `TXN-${Date.now()}`,
        }),
      })

      if (response.ok) {
        await fetchInvoices()
        setSelectedInvoice(null)
      } else {
        const data = await response.json()
        setPaymentError(data.error || "Failed to process payment")
      }
    } catch (error) {
      setPaymentError("Error processing payment")
    } finally {
      setPaymentLoading(null)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return <Badge className="bg-green-500">Paid</Badge>
      case "PENDING":
        return <Badge variant="secondary">Pending</Badge>
      case "OVERDUE":
        return <Badge variant="destructive">Overdue</Badge>
      case "CANCELLED":
        return <Badge variant="outline">Cancelled</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const isOverdue = (dueDate: string, status: string) => {
    return status === "PENDING" && new Date(dueDate) < new Date()
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Invoices & Payments</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invoices & Payments</CardTitle>
        <CardDescription>
          View your billing history and make payments
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border max-h-96 overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Paid Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">{invoice.invoiceNo}</TableCell>
                  <TableCell>${invoice.amount.toFixed(2)}</TableCell>
                  <TableCell>
                    {isOverdue(invoice.dueDate, invoice.status) ? (
                      <Badge variant="destructive">Overdue</Badge>
                    ) : (
                      getStatusBadge(invoice.status)
                    )}
                  </TableCell>
                  <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                  <TableCell>{invoice.paidDate ? formatDate(invoice.paidDate) : "N/A"}</TableCell>
                  <TableCell className="text-right">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedInvoice(invoice)}
                        >
                          <FileText className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Invoice Details</DialogTitle>
                          <DialogDescription>
                            View invoice details and make payment if needed
                          </DialogDescription>
                        </DialogHeader>
                        
                        {selectedInvoice && (
                          <div className="space-y-4">
                            {paymentError && (
                              <Alert variant="destructive">
                                <AlertDescription>{paymentError}</AlertDescription>
                              </Alert>
                            )}
                            
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="text-sm font-medium">Invoice Number</label>
                                <p className="text-sm text-muted-foreground">{selectedInvoice.invoiceNo}</p>
                              </div>
                              <div>
                                <label className="text-sm font-medium">Amount</label>
                                <p className="text-sm font-medium">${selectedInvoice.amount.toFixed(2)}</p>
                              </div>
                              <div>
                                <label className="text-sm font-medium">Status</label>
                                <div className="mt-1">
                                  {isOverdue(selectedInvoice.dueDate, selectedInvoice.status) ? (
                                    <Badge variant="destructive">Overdue</Badge>
                                  ) : (
                                    getStatusBadge(selectedInvoice.status)
                                  )}
                                </div>
                              </div>
                              <div>
                                <label className="text-sm font-medium">Due Date</label>
                                <p className="text-sm text-muted-foreground">{formatDate(selectedInvoice.dueDate)}</p>
                              </div>
                              <div>
                                <label className="text-sm font-medium">Issue Date</label>
                                <p className="text-sm text-muted-foreground">{formatDate(selectedInvoice.createdAt)}</p>
                              </div>
                              <div>
                                <label className="text-sm font-medium">Paid Date</label>
                                <p className="text-sm text-muted-foreground">
                                  {selectedInvoice.paidDate ? formatDate(selectedInvoice.paidDate) : "Not paid"}
                                </p>
                              </div>
                            </div>

                            {selectedInvoice.payments.length > 0 && (
                              <div>
                                <label className="text-sm font-medium mb-2 block">Payment History</label>
                                <div className="space-y-2">
                                  {selectedInvoice.payments.map((payment) => (
                                    <div key={payment.id} className="flex justify-between text-sm p-2 bg-muted rounded">
                                      <div>
                                        <span className="font-medium">${payment.amount.toFixed(2)}</span>
                                        <span className="text-muted-foreground ml-2">via {payment.method}</span>
                                      </div>
                                      <div className="text-muted-foreground">
                                        {formatDate(payment.createdAt)}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {selectedInvoice.status === "PENDING" && (
                              <div className="pt-4 border-t">
                                <div className="flex items-center gap-2 mb-4">
                                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                                  <span className="text-sm font-medium">Make Payment</span>
                                </div>
                                <Button
                                  onClick={() => handlePayment(selectedInvoice.id)}
                                  disabled={paymentLoading === selectedInvoice.id}
                                  className="w-full"
                                >
                                  {paymentLoading === selectedInvoice.id ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  ) : (
                                    <CreditCard className="w-4 h-4 mr-2" />
                                  )}
                                  Pay ${selectedInvoice.amount.toFixed(2)}
                                </Button>
                                <p className="text-xs text-muted-foreground mt-2">
                                  This is a demo payment. In production, this would integrate with real payment gateways.
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {invoices.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No invoices found</p>
            <p className="text-sm">You don't have any billing history yet</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}