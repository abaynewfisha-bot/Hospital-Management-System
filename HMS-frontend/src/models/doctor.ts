import type { User } from './user'

export type DoctorAvailability = 'available' | 'unavailable' | 'on_leave'

export interface Doctor {
  id: number
  doctorCode: string
  departmentId: number
  departmentName: string
  specialization: string
  gender: string
  qualification: string
  licenseNumber: string
  experienceYears: number
  availability: DoctorAvailability
  firstName: string
  lastName: string
  email: string
  phone: string | null
}

export type CreateDoctorInput = Omit<Doctor, 'id' | 'doctorCode' | 'departmentName' | 'departmentId'> & {
  password: string
  department: string
  departmentId?: number
}

export interface DoctorWithUser extends Doctor {
  user?: User
}