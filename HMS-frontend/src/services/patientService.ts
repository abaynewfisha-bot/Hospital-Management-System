import type { Patient, PatientHistory, PatientInput } from '../models/patient'
import { apiDelete, apiGet, apiPatch, apiPost } from './api'

export interface PatientListQuery {
  search?: string
  page?: number
  limit?: number
}

export const patientService = {
  list: (params: PatientListQuery = {}) => apiGet<Patient[]>('/patients', { params }),
  get: (id: number) => apiGet<Patient>(`/patients/${id}`),
  create: (input: PatientInput) => apiPost<Patient>('/patients', input),
  update: (id: number, input: Partial<PatientInput>) => apiPatch<Patient>(`/patients/${id}`, input),
  history: (id: number) => apiGet<PatientHistory>(`/patients/${id}/history`),
  archive: (id: number) => apiDelete(`/patients/${id}`),
}