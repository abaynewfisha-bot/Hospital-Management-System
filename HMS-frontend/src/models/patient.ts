export type PatientGender = 'female' | 'male' | 'non_binary' | 'prefer_not_to_say'

export interface Patient {
  id: number
  patientNumber: string
  title: string | null
  firstName: string
  middleName: string | null
  lastName: string
  dateOfBirth: string | null
  gender: PatientGender
  phone: string
  alternatePhone: string | null
  email: string | null
  nationality: string | null
  state: string | null
  city: string | null
  area: string | null
  address: string | null
  postalCode: string | null
  bloodType: string | null
  emergencyContactName: string | null
  emergencyContactPhone: string | null
  registeredAt: string
  isActive: boolean
}

export type PatientInput = Partial<Omit<Patient, 'id' | 'patientNumber' | 'registeredAt' | 'isActive'>> & {
  firstName: string
  lastName: string
  gender: PatientGender
  phone: string
  idProof?: string | null
  idProofNumber?: string | null
  paymentType?: string | null
  registrationAmount?: number
  discount?: number
  referralCategory?: string | null
  remarks?: string | null
  familyName?: string | null
  emergencyNumber?: string | null
}

export interface PatientHistory {
  appointments: Array<Record<string, unknown>>
  medicalRecords: Array<Record<string, unknown>>
  prescriptions: Array<Record<string, unknown>>
  labOrders: Array<Record<string, unknown>>
  invoices: Array<Record<string, unknown>>
}