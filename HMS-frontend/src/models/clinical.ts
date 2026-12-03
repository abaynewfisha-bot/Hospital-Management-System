export interface MedicalRecord {
  id: number
  patientId: number
  doctorId: number
  appointmentId: number | null
  diagnosis: string
  treatmentPlan: string | null
  clinicalNotes: string | null
  recordedAt: string
  patientNumber?: string
  patientFirstName?: string
  patientLastName?: string
  doctorFirstName?: string
  doctorLastName?: string
}

export interface PatientVitals {
  id: number
  patientId: number
  systolicBloodPressure: number | null
  diastolicBloodPressure: number | null
  heartRate: number | null
  temperatureCelsius: number | null
  respiratoryRate: number | null
  oxygenSaturationPercent: number | null
  weightKg: number | null
  heightCm: number | null
  measuredAt: string
  notes: string | null
}

export interface PatientAllergy {
  id: number
  patientId: number
  allergen: string
  reaction: string | null
  severity: 'mild' | 'moderate' | 'severe' | null
  isActive: boolean
}
