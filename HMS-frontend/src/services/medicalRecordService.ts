import type { MedicalRecord, PatientAllergy, PatientVitals } from '../models/clinical'
import { apiGet, apiPost } from './api'

export const medicalRecordService = {
  list: (params: { patientId?: number; page?: number; limit?: number } = {}) =>
    apiGet<MedicalRecord[]>('/medical-records', { params }),
  create: (input: Partial<MedicalRecord>) => apiPost<MedicalRecord>('/medical-records', input),
  vitals: (patientId: number) => apiGet<PatientVitals[]>(`/medical-records/patients/${patientId}/vitals`),
  addVitals: (patientId: number, input: Partial<PatientVitals>) =>
    apiPost<PatientVitals>(`/medical-records/patients/${patientId}/vitals`, input),
  allergies: (patientId: number) =>
    apiGet<PatientAllergy[]>(`/medical-records/patients/${patientId}/allergies`),
  addAllergy: (patientId: number, input: Partial<PatientAllergy>) =>
    apiPost<PatientAllergy>(`/medical-records/patients/${patientId}/allergies`, input),
}
