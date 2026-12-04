import type { LabOrder, LabTest, Medicine, Prescription } from '../models/pharmacy'
import { apiGet, apiPatch, apiPost } from './api'

export const pharmacyService = {
  medicines: (params: { search?: string; page?: number; limit?: number } = {}) =>
    apiGet<Medicine[]>('/medicines', { params }),
  addMedicine: (input: Partial<Medicine>) => apiPost<Medicine>('/medicines', input),
  updateMedicine: (id: number, input: Partial<Medicine>) => apiPatch<Medicine>(`/medicines/${id}`, input),
  prescriptions: (params: { search?: string; status?: string; page?: number; limit?: number } = {}) =>
    apiGet<Prescription[]>('/prescriptions', { params }),
  prescription: (id: number) => apiGet<Prescription>(`/prescriptions/${id}`),
  createPrescription: (input: Record<string, unknown>) => apiPost<Prescription>('/prescriptions', input),
  dispense: (id: number) => apiPost<Prescription>(`/prescriptions/${id}/dispense`),
  inventory: () => apiGet<Record<string, unknown>>('/inventory/summary'),
  purchases: (params: { page?: number; limit?: number } = {}) =>
    apiGet<Array<Record<string, unknown>>>('/purchase-orders', { params }),
  sales: (params: { page?: number; limit?: number } = {}) =>
    apiGet<Array<Record<string, unknown>>>('/pharmacy/sales', { params }),
  suppliers: () => apiGet<Array<Record<string, unknown>>>('/suppliers'),
  batches: (params: { medicineId?: number; page?: number; limit?: number } = {}) =>
    apiGet<Array<Record<string, unknown>>>('/inventory/batches', { params }),
  receiveStock: (input: Record<string, unknown>) => apiPost<Record<string, unknown>>('/inventory/batches', input),
  adjustStock: (id: number, input: { quantityChange: number; notes: string }) =>
    apiPatch<Record<string, unknown>>(`/inventory/batches/${id}/adjust`, input),
}

export const laboratoryService = {
  tests: (params: { search?: string } = {}) => apiGet<LabTest[]>('/lab/tests', { params }),
  orders: (params: { status?: string; page?: number; limit?: number } = {}) =>
    apiGet<LabOrder[]>('/lab/orders', { params }),
  order: (id: number) => apiGet<LabOrder>(`/lab/orders/${id}`),
  createOrder: (input: Record<string, unknown>) => apiPost<LabOrder>('/lab/orders', input),
  changeStatus: (id: number, status: LabOrder['status']) =>
    apiPatch<LabOrder>(`/lab/orders/${id}/status`, { status }),
  submitResult: (itemId: number, input: Record<string, unknown>) =>
    apiPost<Record<string, unknown>>(`/lab/order-items/${itemId}/result`, input),
}
