import { apiDelete, apiGet, apiPatch, apiPost } from './api'

export interface Nurse {
  id: number
  nurseCode: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  departmentId: number
  departmentName: string
  qualifications: string[]
  experienceYears: number
  shiftPeriod: 'day' | 'evening' | 'night'
  availability: 'available' | 'on_leave' | 'off_duty'
}

export const nurseService = {
  list: (params: { search?: string; availability?: string; page?: number; limit?: number } = {}) =>
    apiGet<Nurse[]>('/nurses', { params }),
  create: (input: Record<string, unknown>) => apiPost<Nurse>('/nurses', input),
  update: (id: number, input: Record<string, unknown>) => apiPatch<Nurse>(`/nurses/${id}`, input),
  deactivate: (id: number) => apiDelete(`/nurses/${id}`),
  shifts: (id: number) => apiGet<Array<Record<string, unknown>>>(`/nurses/${id}/shifts`),
  assignShift: (id: number, input: Record<string, unknown>) =>
    apiPost<Record<string, unknown>>(`/nurses/${id}/shifts`, input),
  assignments: () => apiGet<Array<Record<string, unknown>>>('/nurses/assignments'),
  assignPatient: (input: Record<string, unknown>) =>
    apiPost<Record<string, unknown>>('/nurses/assignments', input),
}
