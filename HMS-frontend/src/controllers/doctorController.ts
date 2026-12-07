import type { CreateDoctorInput, Doctor } from '../models/doctor'
import { doctorService } from '../services/doctorService'

export const doctorController = {
  list: (params?: Parameters<typeof doctorService.list>[0]) => doctorService.list(params),
  get: (id: number): Promise<Doctor> => doctorService.get(id),
  create: (input: CreateDoctorInput) => doctorService.create(input),
  update: (id: number, input: Partial<CreateDoctorInput>) => doctorService.update(id, input),
  deactivate: (id: number) => doctorService.deactivate(id),
  statistics: () => doctorService.statistics(),
}