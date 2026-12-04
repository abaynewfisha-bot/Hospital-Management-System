export interface Medicine {
  id: number
  sku: string
  name: string
  genericName: string | null
  category: string
  dosageForm: string | null
  strength: string | null
  unit: string
  reorderLevel: number
  stockOnHand: number
  nextExpiry: string | null
}

export interface Prescription {
  id: number
  prescriptionNumber: string
  patientId: number
  doctorId: number
  status: 'pending' | 'ready' | 'dispensed' | 'cancelled'
  prescribedAt: string
  patientNumber?: string
  patientFirstName?: string
  patientLastName?: string
  doctorFirstName?: string
  doctorLastName?: string
  medicineCount?: number
  items?: Array<{
    medicineId: number
    medicineName: string
    dosage: string
    frequency: string
    durationDays: number | null
    quantity: number
    instructions: string | null
  }>
}

export interface LabTest {
  id: number
  testCode: string
  name: string
  category: string
  description: string | null
  price: number
}

export interface LabOrder {
  id: number
  orderNumber: string
  patientId: number
  orderingDoctorId: number
  status: 'requested' | 'collected' | 'in_progress' | 'completed' | 'cancelled'
  priority: 'routine' | 'urgent'
  requestedAt: string
  collectedAt?: string | null
  patientNumber?: string
  patientFirstName?: string
  patientLastName?: string
  doctorFirstName?: string
  doctorLastName?: string
  testCount?: number
  items?: Array<{
    id: number
    testName: string
    category: string
    status: string
    resultValue?: string | null
    referenceRange?: string | null
  }>
}
