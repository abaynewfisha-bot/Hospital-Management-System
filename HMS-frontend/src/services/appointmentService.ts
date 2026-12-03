import type { Appointment, AppointmentStatus, CreateAppointmentInput } from '../models/appointment'
import { apiGet, apiPatch, apiPost } from './api'

export interface AppointmentQuery {
  search?: string
  status?: AppointmentStatus
  doctorId?: number
  from?: string
  to?: string
  page?: number
  limit?: number
}

export const appointmentService = {
  list: (params: AppointmentQuery = {}) => apiGet<Appointment[]>('/appointments', { params }),
  create: (input: CreateAppointmentInput) => apiPost<Appointment>('/appointments', input),
  changeStatus: (id: number, status: AppointmentStatus, cancellationReason?: string) =>
    apiPatch<Appointment>(`/appointments/${id}/status`, { status, cancellationReason }),
  reschedule: (id: number, scheduledAt: string, durationMinutes?: number) =>
    apiPatch<Appointment>(`/appointments/${id}/reschedule`, { scheduledAt, durationMinutes }),
  doctorAvailability: (doctorId: number, date: string) =>
    apiGet<Appointment[]>('/appointments/availability', { params: { doctorId, date } }),
}