import { apiGet } from './api'

export interface DashboardSummary {
  patients: number
  appointmentsToday: number
  pendingLabOrders: number
  pendingPrescriptions: number
  unpaidInvoices: number
  lowStockMedicines: number
  recentAppointments: Array<Record<string, unknown>>
}

export interface ReportSummary {
  period: { from: string; to: string }
  patients: { total: number; newPatients: number }
  appointments: { total: number; completed: number; cancelled: number; noShows: number }
  finance: { billed: number; paid: number; outstanding: number }
  byDepartment: Array<{ department: string; appointments: number }>
}

export const dashboardService = {
  summary: () => apiGet<DashboardSummary>('/dashboard'),
  reports: (params: { from?: string; to?: string } = {}) =>
    apiGet<ReportSummary>('/reports/summary', { params }),
  search: (q: string) => apiGet<Record<string, unknown>>('/search', { params: { q } }),
}
