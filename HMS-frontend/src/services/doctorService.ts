import type { CreateDoctorInput, Doctor } from '../models/doctor'
import { apiDelete, apiGet, apiPatch, apiPost } from './api'

export const doctorService = {
  list: (params: { search?: string; availability?: string; page?: number; limit?: number } = {}) =>
    apiGet<Doctor[]>('/doctors', { params }),
  get: (id: number) => apiGet<Doctor>(`/doctors/${id}`),
  create: (input: CreateDoctorInput) => apiPost<Doctor>('/doctors', input),
  update: (id: number, input: Partial<CreateDoctorInput>) => apiPatch<Doctor>(`/doctors/${id}`, input),
  deactivate: (id: number) => apiDelete(`/doctors/${id}`),
  statistics: () => apiGet<Record<string, unknown>>('/doctors/stats'),
}
