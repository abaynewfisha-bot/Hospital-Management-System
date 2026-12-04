import { randomUUID } from 'node:crypto'
import type { Request, Response } from 'express'
import type { PoolClient } from 'pg'
import { pool } from '../config/database'
import { listAppointments } from '../models/appointmentModel'
import { asyncHandler, bodyObject, camelize, numericId, optionalText, pagination, requiredText, sendData } from '../utils/http'
import { HttpError } from '../utils/http'

function appointmentStatus(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'status must be text.')
  const status = value.toLowerCase().replace(/[\s-]+/g, '_')
  const aliases: Record<string, string> = {
    upcoming: 'scheduled',
    pending: 'requested',
  }
  const normalized = aliases[status] || status
  if (!['requested', 'scheduled', 'confirmed', 'waiting', 'in_progress', 'completed', 'cancelled', 'no_show'].includes(normalized)) {
    throw new HttpError(400, 'Appointment status is not supported.')
  }
  return normalized
}

function appointmentNumber(): string {
  return `APT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 8).toUpperCase()}`
}

async function doctorIdForRequest(request: Request, suppliedId?: unknown): Promise<number> {
  if (request.user?.role !== 'doctor') {
    if (suppliedId === undefined) throw new HttpError(400, 'doctorId is required.')
    return numericId(suppliedId, 'doctorId')
  }
  const result = await pool.query<{ id: string }>('SELECT id FROM doctors WHERE user_id = $1', [request.user.id])
  if (!result.rowCount) throw new HttpError(403, 'The signed-in account is not linked to a doctor profile.')
  return Number(result.rows[0].id)
}

async function ensureSlotAvailable(
  client: PoolClient,
  doctorId: number,
  scheduledAt: string,
  durationMinutes: number,
  excludeId?: number,
) {
  await client.query('SELECT pg_advisory_xact_lock($1)', [doctorId])
  const overlap = await client.query(
    `SELECT id FROM appointments
     WHERE doctor_id = $1 AND status NOT IN ('cancelled', 'completed', 'no_show')
       AND scheduled_at < $2::timestamptz + ($3::int * INTERVAL '1 minute')
       AND scheduled_at + (duration_minutes * INTERVAL '1 minute') > $2::timestamptz
       AND ($4::bigint IS NULL OR id <> $4)
     LIMIT 1`,
    [doctorId, scheduledAt, durationMinutes, excludeId ?? null],
  )
  if (overlap.rowCount) throw new HttpError(409, 'The doctor already has an appointment during this time.')
}

export const listAppointmentsHandler = asyncHandler(async (request: Request, response: Response) => {
  const { limit, offset } = pagination(request)
  const status = typeof request.query.status === 'string' ? appointmentStatus(request.query.status) : null
  const from = typeof request.query.from === 'string' ? request.query.from : null
  const to = typeof request.query.to === 'string' ? request.query.to : null
  let doctorId: number | null = null
  if (request.user?.role === 'doctor') doctorId = await doctorIdForRequest(request)
  else if (typeof request.query.doctorId === 'string') doctorId = numericId(request.query.doctorId, 'doctorId')
  const result = await listAppointments({
    search: typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 120) : '',
    status,
    from,
    to,
    doctorId,
    limit,
    offset,
  })
  response.setHeader('X-Total-Count', result.rowCount ?? 0)
  sendData(response, result.rows.map(camelize))
})

export const createAppointment = asyncHandler(async (request: Request, response: Response) => {
  const body = bodyObject(request.body)
  const patientId = numericId(body.patientId, 'patientId')
  const doctorId = await doctorIdForRequest(request, body.doctorId)
  const scheduledAt = requiredText(body.scheduledAt ?? body.date, 'scheduledAt', 50)
  const durationMinutes = body.durationMinutes === undefined ? 30 : Number(body.durationMinutes)
  if (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 480) {
    throw new HttpError(400, 'durationMinutes must be between 5 and 480.')
  }
  const visitType = requiredText(body.visitType, 'visitType', 120)
  const reason = optionalText(body.reason, 'reason', 2000)
  const notes = optionalText(body.notes, 'notes', 5000)
  const status = body.status === undefined ? 'scheduled' : appointmentStatus(body.status)

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const doctor = await client.query<{ department_id: string }>(
      `SELECT department_id FROM doctors WHERE id = $1 AND availability = 'available'`,
      [doctorId],
    )
    if (!doctor.rowCount) throw new HttpError(404, 'Available doctor not found.')
    const patient = await client.query('SELECT id FROM patients WHERE id = $1 AND is_active = TRUE', [patientId])
    if (!patient.rowCount) throw new HttpError(404, 'Patient not found.')
    await ensureSlotAvailable(client, doctorId, scheduledAt, durationMinutes)
    const result = await client.query(
      `INSERT INTO appointments
       (appointment_number, patient_id, doctor_id, department_id, scheduled_at,
        duration_minutes, visit_type, reason, notes, status, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        appointmentNumber(), patientId, doctorId, doctor.rows[0].department_id,
        scheduledAt, durationMinutes, visitType, reason, notes, status, request.user!.id,
      ],
    )
    await client.query('COMMIT')
    sendData(response, camelize(result.rows[0]), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
})

export const updateAppointmentStatus = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const body = bodyObject(request.body)
  const status = appointmentStatus(body.status)
  if (request.user?.role === 'doctor') {
    const doctorId = await doctorIdForRequest(request)
    const appointment = await pool.query('SELECT doctor_id FROM appointments WHERE id=$1', [id])
    if (!appointment.rowCount) throw new HttpError(404, 'Appointment not found.')
    if (Number(appointment.rows[0].doctor_id) !== doctorId) throw new HttpError(403, 'You can only update your own appointments.')
  }
  if (status === 'cancelled') {
    const reason = optionalText(body.cancellationReason, 'cancellationReason', 1000)
    const result = await pool.query(
      `UPDATE appointments SET status = 'cancelled', cancelled_at = NOW(),
       cancellation_reason = $1, updated_at = NOW()
       WHERE id = $2 AND status NOT IN ('completed', 'cancelled', 'no_show') RETURNING *`,
      [reason, id],
    )
    if (!result.rowCount) throw new HttpError(404, 'Active appointment not found.')
    sendData(response, camelize(result.rows[0]))
    return
  }
  const result = await pool.query(
    `UPDATE appointments SET status = $1, updated_at = NOW()
     WHERE id = $2 AND status NOT IN ('completed', 'cancelled', 'no_show') RETURNING *`,
    [status, id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Active appointment not found.')
  sendData(response, camelize(result.rows[0]))
})

export const rescheduleAppointment = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const body = bodyObject(request.body)
  const scheduledAt = requiredText(body.scheduledAt, 'scheduledAt', 50)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const current = await client.query(
      `SELECT * FROM appointments WHERE id = $1 AND status NOT IN ('cancelled', 'completed', 'no_show') FOR UPDATE`,
      [id],
    )
    if (!current.rowCount) throw new HttpError(404, 'Active appointment not found.')
    const appointment = current.rows[0]
    if (request.user?.role === 'doctor' && await doctorIdForRequest(request) !== Number(appointment.doctor_id)) {
      throw new HttpError(403, 'You can only reschedule your own appointments.')
    }
    const duration = Number(body.durationMinutes ?? appointment.duration_minutes)
    if (!Number.isInteger(duration) || duration < 5 || duration > 480) {
      throw new HttpError(400, 'durationMinutes must be between 5 and 480.')
    }
    await ensureSlotAvailable(client, Number(appointment.doctor_id), scheduledAt, duration, id)
    const newNumber = appointmentNumber()
    const moved = await client.query(
      `INSERT INTO appointments
       (appointment_number, patient_id, doctor_id, department_id, scheduled_at, duration_minutes,
        visit_type, reason, status, notes, rescheduled_from_id, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'scheduled',$9,$10,$11) RETURNING *`,
      [
        newNumber, appointment.patient_id, appointment.doctor_id, appointment.department_id,
        scheduledAt, duration, appointment.visit_type, appointment.reason, appointment.notes,
        id, request.user!.id,
      ],
    )
    await client.query(
      `UPDATE appointments SET status = 'cancelled', cancelled_at = NOW(),
       cancellation_reason = $1, updated_at = NOW() WHERE id = $2`,
      [`Rescheduled as ${newNumber}`, id],
    )
    await client.query('COMMIT')
    sendData(response, camelize(moved.rows[0]), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
})

export const doctorAvailability = asyncHandler(async (request: Request, response: Response) => {
  const doctorId = numericId(request.query.doctorId, 'doctorId')
  const date = requiredText(request.query.date, 'date', 10)
  const result = await pool.query(
    `SELECT a.id, a.appointment_number, a.scheduled_at, a.duration_minutes, a.status,
            p.patient_number, p.first_name AS patient_first_name, p.last_name AS patient_last_name
     FROM appointments a JOIN patients p ON p.id = a.patient_id
     WHERE a.doctor_id = $1 AND a.scheduled_at::date = $2::date
       AND a.status NOT IN ('cancelled', 'completed', 'no_show')
     ORDER BY a.scheduled_at`,
    [doctorId, date],
  )
  sendData(response, result.rows.map(camelize))
})