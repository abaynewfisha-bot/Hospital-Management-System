import { randomUUID } from 'node:crypto'
import type { Request, Response } from 'express'
import { pool } from '../config/database'
import { searchPatients } from '../models/patientModel'
import {
  asyncHandler,
  bodyObject,
  camelize,
  numericId,
  optionalText,
  pagination,
  requiredText,
  sendData,
} from '../utils/http'
import { HttpError } from '../utils/http'

const fields: Record<string, string> = {
  title: 'title',
  firstName: 'first_name',
  middleName: 'middle_name',
  lastName: 'last_name',
  surname: 'last_name',
  dateOfBirth: 'date_of_birth',
  gender: 'gender',
  phone: 'phone',
  contact: 'phone',
  alternatePhone: 'alternate_phone',
  alternateNumber: 'alternate_phone',
  email: 'email',
  nationality: 'nationality',
  state: 'state',
  city: 'city',
  area: 'area',
  address: 'address',
  postalCode: 'postal_code',
  pinCode: 'postal_code',
  bloodType: 'blood_type',
  bloodGroup: 'blood_type',
  idProofType: 'id_proof_type',
  idProof: 'id_proof_type',
  idProofNumber: 'id_proof_number',
  familyContactName: 'family_contact_name',
  familyName: 'family_contact_name',
  emergencyContactName: 'emergency_contact_name',
  emergencyContactPhone: 'emergency_contact_phone',
  emergencyNumber: 'emergency_contact_phone',
  registrationPaymentMethod: 'registration_payment_method',
  paymentType: 'registration_payment_method',
  registrationFee: 'registration_fee',
  registrationAmount: 'registration_fee',
  registrationDiscount: 'registration_discount',
  discount: 'registration_discount',
  referralSource: 'referral_source',
  referralCategory: 'referral_source',
  remarks: 'remarks',
}

function normalizedGender(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'gender is required.')
  const gender = value.toLowerCase().replace(/[\s-]+/g, '_')
  if (gender === 'other') return 'non_binary'
  if (['female', 'male', 'non_binary', 'prefer_not_to_say'].includes(gender)) return gender
  throw new HttpError(400, 'gender must be female, male, non_binary, or prefer_not_to_say.')
}

function normalizePaymentMethod(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string') throw new HttpError(400, 'paymentType must be text.')
  const method = value.toLowerCase().replace(/[\s-]+/g, '_')
  if (method === 'card') return 'card'
  if (['cash', 'credit_card', 'check', 'eft', 'bank_transfer', 'insurance', 'other'].includes(method)) {
    return method
  }
  throw new HttpError(400, 'paymentType is not supported.')
}

function patientValues(body: Record<string, unknown>, creating: boolean) {
  const values: Record<string, unknown> = {}
  for (const [key, column] of Object.entries(fields)) {
    if (body[key] === undefined || ['gender', 'paymentType', 'registrationPaymentMethod'].includes(key)) continue
    values[column] = body[key]
  }
  if (creating) {
    values.first_name = requiredText(body.firstName, 'firstName', 100)
    values.last_name = requiredText(body.lastName ?? body.surname, 'lastName', 100)
    values.gender = normalizedGender(body.gender)
    values.phone = requiredText(body.phone ?? body.contact, 'phone', 32)
  } else if (body.gender !== undefined) {
    values.gender = normalizedGender(body.gender)
  }
  const paymentMethod = body.registrationPaymentMethod ?? body.paymentType
  if (paymentMethod !== undefined) values.registration_payment_method = normalizePaymentMethod(paymentMethod)
  for (const name of ['title', 'middleName', 'email', 'nationality', 'state', 'city', 'area', 'address', 'postalCode', 'pinCode', 'idProofType', 'idProof', 'idProofNumber', 'familyContactName', 'familyName', 'emergencyContactName', 'emergencyContactPhone', 'emergencyNumber', 'referralSource', 'referralCategory', 'remarks', 'alternatePhone', 'alternateNumber']) {
    if (body[name] !== undefined) {
      const column = fields[name]
      values[column] = optionalText(body[name], name, 500)
    }
  }
  return values
}

function validateDoctorPatientAccess(request: Request, patientId: number) {
  if (request.user?.role === 'doctor') {
    return pool.query(
      `SELECT 1 FROM medical_records mr
       JOIN doctors d ON d.id = mr.doctor_id
       WHERE mr.patient_id = $1 AND d.user_id = $2
       UNION ALL
       SELECT 1 FROM appointments a
       JOIN doctors d ON d.id = a.doctor_id
       WHERE a.patient_id = $1 AND d.user_id = $2
       LIMIT 1`,
      [patientId, request.user.id],
    ).then((result) => {
      if (!result.rowCount) throw new HttpError(403, 'You do not have access to this patient.')
    })
  }
  if (request.user?.role === 'nurse') {
    return pool.query(
      `SELECT 1 FROM nurse_assignments a JOIN nurses n ON n.id=a.nurse_id
       WHERE n.user_id=$1 AND a.patient_id=$2 AND a.ends_at IS NULL LIMIT 1`,
      [request.user.id, patientId],
    ).then((result) => {
      if (!result.rowCount) throw new HttpError(403, 'You are not assigned to this patient.')
    })
  }
  return Promise.resolve()
}

export const listPatients = asyncHandler(async (request: Request, response: Response) => {
  const { page, limit, offset } = pagination(request)
  const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 120) : ''
  const result = await searchPatients(search, limit, offset, request.user?.role, request.user?.id)
  response.setHeader('X-Total-Count', result.total)
  response.setHeader('X-Page', page)
  sendData(response, result.rows.map((row) => camelize(row)), 200)
})

export const getPatient = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  await validateDoctorPatientAccess(request, id)
  const result = await pool.query(
    `SELECT p.*, u.first_name AS created_by_first_name, u.last_name AS created_by_last_name
     FROM patients p LEFT JOIN users u ON u.id = p.created_by
     WHERE p.id = $1 AND p.is_active = TRUE`,
    [id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Patient not found.')
  sendData(response, camelize(result.rows[0]))
})

export const createPatient = asyncHandler(async (request: Request, response: Response) => {
  const body = bodyObject(request.body)
  const values = patientValues(body, true)
  values.patient_number = `UMR-${new Date().getFullYear().toString().slice(-2)}${randomUUID().slice(0, 6).toUpperCase()}`
  const columns = Object.keys(values)
  const placeholders = columns.map((_, index) => `$${index + 1}`)
  const result = await pool.query(
    `INSERT INTO patients (${columns.join(', ')}, created_by)
     VALUES (${placeholders.join(', ')}, $${columns.length + 1})
     RETURNING *`,
    [...Object.values(values), request.user!.id],
  )
  sendData(response, camelize(result.rows[0]), 201)
})

export const updatePatient = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  await validateDoctorPatientAccess(request, id)
  const values = patientValues(bodyObject(request.body), false)
  const columns = Object.keys(values)
  if (!columns.length) throw new HttpError(400, 'Provide at least one patient field to update.')
  const assignments = columns.map((column, index) => `${column} = $${index + 1}`)
  const result = await pool.query(
    `UPDATE patients SET ${assignments.join(', ')}, updated_at = NOW()
     WHERE id = $${columns.length + 1} AND is_active = TRUE RETURNING *`,
    [...Object.values(values), id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Patient not found.')
  sendData(response, camelize(result.rows[0]))
})

export const archivePatient = asyncHandler(async (request: Request, response: Response) => {
  if (request.user?.role !== 'admin') throw new HttpError(403, 'Only administrators can archive patient records.')
  const id = numericId(request.params.id)
  const result = await pool.query(
    'UPDATE patients SET is_active = FALSE, updated_at = NOW() WHERE id = $1 AND is_active = TRUE RETURNING id',
    [id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Patient not found.')
  response.status(204).end()
})

export const patientHistory = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  await validateDoctorPatientAccess(request, id)
  const [appointments, records, prescriptions, labs, invoices] = await Promise.all([
    pool.query(
      `SELECT a.id, a.appointment_number, a.scheduled_at, a.status, a.visit_type,
              u.first_name AS doctor_first_name, u.last_name AS doctor_last_name
       FROM appointments a JOIN doctors d ON d.id = a.doctor_id JOIN users u ON u.id = d.user_id
       WHERE a.patient_id = $1 ORDER BY a.scheduled_at DESC LIMIT 50`,
      [id],
    ),
    pool.query(
      'SELECT id, diagnosis, treatment_plan, clinical_notes, recorded_at FROM medical_records WHERE patient_id = $1 ORDER BY recorded_at DESC LIMIT 50',
      [id],
    ),
    pool.query(
      'SELECT id, prescription_number, status, prescribed_at FROM prescriptions WHERE patient_id = $1 ORDER BY prescribed_at DESC LIMIT 50',
      [id],
    ),
    pool.query(
      'SELECT id, order_number, status, requested_at FROM lab_orders WHERE patient_id = $1 ORDER BY requested_at DESC LIMIT 50',
      [id],
    ),
    pool.query(
      'SELECT id, invoice_number, status, total_amount, created_at FROM invoices WHERE patient_id = $1 ORDER BY created_at DESC LIMIT 50',
      [id],
    ),
  ])
  sendData(response, {
    appointments: appointments.rows.map(camelize),
    medicalRecords: records.rows.map(camelize),
    prescriptions: prescriptions.rows.map(camelize),
    labOrders: labs.rows.map(camelize),
    invoices: invoices.rows.map(camelize),
  })
})