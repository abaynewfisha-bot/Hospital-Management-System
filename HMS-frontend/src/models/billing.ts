export type InvoiceStatus = 'draft' | 'pending' | 'issued' | 'partially_paid' | 'paid' | 'void'

export interface Invoice {
  id: number
  invoiceNumber: string
  patientId: number
  status: InvoiceStatus
  currency: string
  subtotal: number
  taxAmount: number
  totalAmount: number
  paidAmount?: number
  patientNumber?: string
  patientFirstName?: string
  patientLastName?: string
  items?: Array<{
    description: string
    quantity: number
    unitPrice: number
    lineTotal: number
  }>
}

export interface Payment {
  id: number
  paymentNumber: string
  invoiceId: number | null
  amount: number
  method: string
  status: string
  paidAt: string | null
  createdAt?: string
  adjustmentAmount?: number
  payer?: string | null
  claimReference?: string | null
  remittanceNumber?: string | null
  invoiceNumber?: string
  patientFirstName?: string
  patientLastName?: string
}
