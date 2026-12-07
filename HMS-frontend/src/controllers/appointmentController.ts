import type { Appointment, AppointmentStatus, CreateAppointmentInput } from '../models/appointment'
import { appointmentService } from '../services/appointmentService'

export const appointmentController = {
  list: (params?: Parameters<typeof appointmentService.list>[0]) => appointmentService.list(params),
  create: (input: CreateAppointmentInput) => appointmentService.create(input),
  changeStatus: (id: number, status: AppointmentStatus) => appointmentService.changeStatus(id, status),
  reschedule: (id: number, scheduledAt: string, durationMinutes?: number) =>
    appointmentService.reschedule(id, scheduledAt, durationMinutes),
  findAvailable: (doctorId: number, date: string): Promise<Appointment[]> =>
    appointmentService.doctorAvailability(doctorId, date),
}