import type { Request, Response } from 'express'
import { pool } from '../config/database'
import { listMedicalRecords } from '../models/medicalRecordModel'
import { asyncHandler, bodyObject, camelize, numericId, optionalText, pagination, requiredText, sendData } from '../utils/http'
import { HttpError } from '../utils/http'

async function assertPatientAccess(request: Request, patientId: number): Promise<number | null> {
  if (request.user?.role === 'doctor') {
    const result = await pool.query<{ id: string }>(
      `SELECT d.id FROM doctors d
       WHERE d.user_id=$1 AND (
         EXISTS (SELECT 1 FROM appointments a WHERE a.doctor_id=d.id AND a.patient_id=$2)
         OR EXISTS (SELECT 1 FROM medical_records mr WHERE mr.doctor_id=d.id AND mr.patient_id=$2)
       )`,
      [request.user.id, patientId],
    )
    if (!result.rowCount) throw new HttpError(403, 'You do not have access to this patient.')
    return Number(result.rows[0].id)
  }
  if (request.user?.role === 'nurse') {
    const assignment = await pool.query(
      `SELECT 1 FROM nurse_assignments a JOIN nurses n ON n.id=a.nurse_id
       WHERE n.user_id=$1 AND a.patient_id=$2 AND a.ends_at IS NULL LIMIT 1`,
      [request.user.id, patientId],
    )
    if (!assignment.rowCount) throw new HttpError(403, 'You are not assigned to this patient.')
  }
  return null
}

export const listMedicalRecordsHandler = asyncHandler(async (request: Request, response: Response) => {
  const { limit, offset } = pagination(request)
  const patientId = typeof request.query.patientId === 'string' ? numericId(request.query.patientId, 'patientId') : null
  let doctorId: number | null = null
  let nurseId: number | null = null
  if (request.user?.role === 'doctor') {
    const doctor = await pool.query<{ id: string }>('SELECT id FROM doctors WHERE user_id=$1', [request.user.id])
    if (!doctor.rowCount) throw new HttpError(403, 'The signed-in account is not linked to a doctor profile.')
    doctorId = Number(doctor.rows[0].id)
  }
  if (request.user?.role === 'nurse') {
    const nurse = await pool.query<{ id: string }>('SELECT id FROM nurses WHERE user_id=$1', [request.user.id])
    if (!nurse.rowCount) throw new HttpError(403, 'The signed-in account is not linked to a nurse profile.')
    nurseId = Number(nurse.rows[0].id)
  }
  if (patientId) await assertPatientAccess(request, patientId)
  const result = await listMedicalRecords(patientId, doctorId, nurseId, limit, offset)
  sendData(response, result.rows.map(camelize))
})

export const getMedicalRecord = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const result = await pool.query('SELECT * FROM medical_records WHERE id=$1', [id])
  if (!result.rowCount) throw new HttpError(404, 'Medical record not found.')
  await assertPatientAccess(request, Number(result.rows[0].patient_id))
  sendData(response, camelize(result.rows[0]))
})

export const createMedicalRecord = asyncHandler(async (request: Request, response: Response) => {
  const body = bodyObject(request.body)
  const patientId = numericId(body.patientId, 'patientId')
  const ownDoctorId = await assertPatientAccess(request, patientId)
  let doctorId = ownDoctorId
  if (!doctorId) {
    if (request.user?.role !== 'doctor' && body.doctorId === undefined) {
      throw new HttpError(400, 'doctorId is required.')
    }
    if (request.user?.role === 'doctor') {
      const doctor = await pool.query('SELECT id FROM doctors WHERE user_id=$1', [request.user.id])
      if (!doctor.rowCount) throw new HttpError(403, 'The signed-in account is not linked to a doctor profile.')
      doctorId = Number(doctor.rows[0].id)
    } else {
      doctorId = numericId(body.doctorId, 'doctorId')
    }
  }
  const appointmentId = body.appointmentId === undefined || body.appointmentId === null
    ? null
    : numericId(body.appointmentId, 'appointmentId')
  if (appointmentId) {
    const appointment = await pool.query(
      'SELECT 1 FROM appointments WHERE id=$1 AND patient_id=$2 AND doctor_id=$3',
      [appointmentId, patientId, doctorId],
    )
    if (!appointment.rowCount) throw new HttpError(400, 'The appointment must belong to this patient and doctor.')
  }
  const result = await pool.query(
    `INSERT INTO medical_records (patient_id,doctor_id,appointment_id,diagnosis,treatment_plan,clinical_notes)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [
      patientId,
      doctorId,
      appointmentId,
      requiredText(body.diagnosis, 'diagnosis', 5000),
      optionalText(body.treatmentPlan, 'treatmentPlan', 5000),
      optionalText(body.clinicalNotes, 'clinicalNotes', 10000),
    ],
  )
  sendData(response, camelize(result.rows[0]), 201)
})

export const listVitals = asyncHandler(async (request: Request, response: Response) => {
  const patientId = numericId(request.params.patientId, 'patientId')
  await assertPatientAccess(request, patientId)
  const result = await pool.query(
    'SELECT * FROM patient_vitals WHERE patient_id=$1 ORDER BY measured_at DESC LIMIT 100',
    [patientId],
  )
  sendData(response, result.rows.map(camelize))
})

export const createVitals = asyncHandler(async (request: Request, response: Response) => {
  const patientId = numericId(request.params.patientId, 'patientId')
  await assertPatientAccess(request, patientId)
  const body = bodyObject(request.body)
  const columns = [
    'systolicBloodPressure',
    'diastolicBloodPressure',
    'heartRate',
    'temperatureCelsius',
    'respiratoryRate',
    'oxygenSaturationPercent',
    'weightKg',
    'heightCm',
  ] as const
  const map: Record<typeof columns[number], string> = {
    systolicBloodPressure: 'systolic_blood_pressure',
    diastolicBloodPressure: 'diastolic_blood_pressure',
    heartRate: 'heart_rate',
    temperatureCelsius: 'temperature_celsius',
    respiratoryRate: 'respiratory_rate',
    oxygenSaturationPercent: 'oxygen_saturation_percent',
    weightKg: 'weight_kg',
    heightCm: 'height_cm',
  }
  const fields: string[] = []
  const values: unknown[] = [patientId, request.user!.id]
  for (const key of columns) {
    if (body[key] === undefined || body[key] === null || body[key] === '') continue
    const number = Number(body[key])
    if (!Number.isFinite(number)) throw new HttpError(400, `${key} must be a number.`)
    fields.push(map[key])
    values.push(number)
  }
  if (!fields.length) throw new HttpError(400, 'Provide at least one vital measurement.')
  const result = await pool.query(
    `INSERT INTO patient_vitals (patient_id,recorded_by,${fields.join(',')})
     VALUES ($1,$2,${fields.map((_, index) => `$${index + 3}`).join(',')}) RETURNING *`,
    values,
  )
  sendData(response, camelize(result.rows[0]), 201)
})

export const listAllergies = asyncHandler(async (request: Request, response: Response) => {
  const patientId = numericId(request.params.patientId, 'patientId')
  await assertPatientAccess(request, patientId)
  const result = await pool.query(
    'SELECT * FROM patient_allergies WHERE patient_id=$1 AND is_active=TRUE ORDER BY allergen',
    [patientId],
  )
  sendData(response, result.rows.map(camelize))
})

export const addAllergy = asyncHandler(async (request: Request, response: Response) => {
  const patientId = numericId(request.params.patientId, 'patientId')
  await assertPatientAccess(request, patientId)
  const body = bodyObject(request.body)
  const severity = body.severity === undefined || body.severity === null ? null : requiredText(body.severity, 'severity', 24).toLowerCase()
  if (severity && !['mild', 'moderate', 'severe'].includes(severity)) throw new HttpError(400, 'severity must be mild, moderate, or severe.')
  const result = await pool.query(
    `INSERT INTO patient_allergies (patient_id,allergen,reaction,severity,recorded_by)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [
      patientId,
      requiredText(body.allergen, 'allergen', 160),
      optionalText(body.reaction, 'reaction', 2000),
      severity,
      request.user!.id,
    ],
  )
  sendData(response, camelize(result.rows[0]), 201)
})

export const deactivateAllergy = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const allergy = await pool.query<{ patient_id: string }>(
    'SELECT patient_id FROM patient_allergies WHERE id=$1 AND is_active=TRUE',
    [id],
  )
  if (!allergy.rowCount) throw new HttpError(404, 'Active allergy not found.')
  await assertPatientAccess(request, Number(allergy.rows[0].patient_id))
  const result = await pool.query(
    'UPDATE patient_allergies SET is_active=FALSE,updated_at=NOW() WHERE id=$1 AND is_active=TRUE RETURNING *',
    [id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Active allergy not found.')
  sendData(response, camelize(result.rows[0]))
})