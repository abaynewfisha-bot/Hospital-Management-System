import type { Invoice, Payment } from '../models/billing'
import { apiGet, apiPatch, apiPost } from './api'

export const billingService = {
  invoices: (params: { search?: string; status?: string; page?: number; limit?: number } = {}) =>
    apiGet<Invoice[]>('/payments/invoices', { params }),
  invoice: (id: number) => apiGet<Invoice>(`/payments/invoices/${id}`),
  createInvoice: (input: Record<string, unknown>) => apiPost<Invoice>('/payments/invoices', input),
  updateInvoiceStatus: (id: number, status: 'issued' | 'void') =>
    apiPatch<Invoice>(`/payments/invoices/${id}/status`, { status }),
  payments: (params: { page?: number; limit?: number } = {}) =>
    apiGet<Payment[]>('/payments', { params }),
  addPayment: (input: Record<string, unknown>) => apiPost<Payment>('/payments', input),
}
