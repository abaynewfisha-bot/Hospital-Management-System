export type AppointmentStatus =
  | 'requested'
  | 'scheduled'
  | 'confirmed'
  | 'waiting'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'

export interface Appointment {
  id: number
  appointmentNumber: string
  patientId: number
  doctorId: number
  departmentId: number
  scheduledAt: string
  durationMinutes: number
  visitType: string
  reason: string | null
  status: AppointmentStatus
  notes: string | null
  patientNumber?: string
  patientFirstName?: string
  patientLastName?: string
  doctorFirstName?: string
  doctorLastName?: string
  specialization?: string
  departmentName?: string
}

export type CreateAppointmentInput = Pick<Appointment, 'patientId' | 'doctorId' | 'scheduledAt' | 'visitType'> &
  Partial<Pick<Appointment, 'durationMinutes' | 'reason' | 'notes'>>