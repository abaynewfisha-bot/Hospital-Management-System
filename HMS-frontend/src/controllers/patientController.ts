import type { Patient, PatientHistory, PatientInput } from '../models/patient'
import { patientService } from '../services/patientService'

export const patientController = {
  list: (params?: Parameters<typeof patientService.list>[0]) => patientService.list(params),
  get: (id: number): Promise<Patient> => patientService.get(id),
  create: (input: PatientInput) => patientService.create(input),
  update: (id: number, input: Partial<PatientInput>) => patientService.update(id, input),
  history: (id: number): Promise<PatientHistory> => patientService.history(id),
  archive: (id: number) => patientService.archive(id),
}