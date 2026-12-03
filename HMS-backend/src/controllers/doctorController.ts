import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import type { Request, Response } from 'express'
import { pool } from '../config/database'
import { listDoctors } from '../models/doctorModel'
import { asyncHandler, bodyObject, camelize, numericId, optionalText, pagination, requiredText, sendData } from '../utils/http'
import { HttpError } from '../utils/http'

function normalizeGender(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'gender is required.')
  const gender = value.toLowerCase().replace(/[\s-]+/g, '_')
  if (!['female', 'male', 'non_binary', 'prefer_not_to_say'].includes(gender)) {
    throw new HttpError(400, 'gender is not supported.')
  }
  return gender
}

function normalizeAvailability(value: unknown): 'available' | 'unavailable' | 'on_leave' {
  if (typeof value !== 'string') throw new HttpError(400, 'availability is required.')
  const normalized = value.toLowerCase().replace(/[\s-]+/g, '_')
  if (!['available', 'unavailable', 'on_leave'].includes(normalized)) {
    throw new HttpError(400, 'availability must be available, unavailable, or on_leave.')
  }
  return normalized as 'available' | 'unavailable' | 'on_leave'
}

export const listDoctorsHandler = asyncHandler(async (request: Request, response: Response) => {
  const { limit, offset } = pagination(request)
  let availability: string | null = null
  if (typeof request.query.availability === 'string') availability = normalizeAvailability(request.query.availability)
  const result = await listDoctors({
    search: typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 120) : '',
    availability,
    limit,
    offset,
  })
  sendData(response, result.rows.map(camelize))
})

export const getDoctor = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const result = await pool.query(
    `SELECT d.*, u.email, u.first_name, u.last_name, u.phone, dep.name AS department_name
     FROM doctors d JOIN users u ON u.id = d.user_id
     JOIN departments dep ON dep.id = d.department_id
     WHERE d.id = $1 AND u.is_active = TRUE`,
    [id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Doctor not found.')
  if (request.user?.role === 'doctor') {
    const own = await pool.query('SELECT id FROM doctors WHERE id = $1 AND user_id = $2', [id, request.user.id])
    if (!own.rowCount) throw new HttpError(403, 'You can only view your own doctor profile.')
  }
  sendData(response, camelize(result.rows[0]))
})

export const createDoctor = asyncHandler(async (request: Request, response: Response) => {
  const body = bodyObject(request.body)
  const email = requiredText(body.email, 'email', 254).toLowerCase()
  const firstName = requiredText(body.firstName, 'firstName', 100)
  const lastName = requiredText(body.lastName, 'lastName', 100)
  const password = requiredText(body.password, 'password', 200)
  if (password.length < 10) throw new HttpError(400, 'password must contain at least 10 characters.')
  const departmentId = body.departmentId !== undefined
    ? numericId(body.departmentId, 'departmentId')
    : null
  const departmentName = body.department ?? body.departmentName
  if (!departmentId && typeof departmentName !== 'string') throw new HttpError(400, 'departmentId or department is required.')
  const experience = Number(body.experienceYears ?? body.experience ?? 0)
  if (!Number.isInteger(experience) || experience < 0 || experience > 80) {
    throw new HttpError(400, 'experienceYears must be an integer from 0 to 80.')
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const department = departmentId
      ? await client.query('SELECT id FROM departments WHERE id = $1 AND is_active = TRUE', [departmentId])
      : await client.query('SELECT id FROM departments WHERE LOWER(name) = LOWER($1) AND is_active = TRUE', [departmentName])
    if (!department.rowCount) throw new HttpError(400, 'The selected department does not exist.')
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await client.query(
      `INSERT INTO users (email, password_hash, role, first_name, last_name, phone)
       VALUES ($1,$2,'doctor',$3,$4,$5) RETURNING id`,
      [email, passwordHash, firstName, lastName, optionalText(body.phone, 'phone', 32)],
    )
    const doctor = await client.query(
      `INSERT INTO doctors
       (user_id, doctor_code, department_id, specialization, gender, qualification,
        license_number, experience_years, availability)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        user.rows[0].id,
        typeof body.doctorCode === 'string' && body.doctorCode.trim()
          ? body.doctorCode.trim()
          : `DR-${randomUUID().slice(0, 8).toUpperCase()}`,
        department.rows[0].id,
        requiredText(body.specialization, 'specialization', 120),
        normalizeGender(body.gender),
        requiredText(body.qualification, 'qualification', 1000),
        requiredText(body.licenseNumber, 'licenseNumber', 80),
        experience,
        body.availability === undefined ? 'available' : normalizeAvailability(body.availability),
      ],
    )
    await client.query('COMMIT')
    sendData(response, camelize({ ...doctor.rows[0], user_id: user.rows[0].id }), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
})

export const updateDoctor = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const body = bodyObject(request.body)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const existing = await client.query('SELECT user_id, department_id FROM doctors WHERE id = $1 FOR UPDATE', [id])
    if (!existing.rowCount) throw new HttpError(404, 'Doctor not found.')

    const doctorFields: Record<string, unknown> = {}
    const doctorMap: Record<string, string> = {
      specialization: 'specialization',
      qualification: 'qualification',
      licenseNumber: 'license_number',
      experienceYears: 'experience_years',
    }
    for (const [field, column] of Object.entries(doctorMap)) {
      if (body[field] !== undefined) doctorFields[column] = body[field]
    }
    if (body.availability !== undefined) doctorFields.availability = normalizeAvailability(body.availability)
    if (body.gender !== undefined) doctorFields.gender = normalizeGender(body.gender)
    if (body.departmentId !== undefined) doctorFields.department_id = numericId(body.departmentId, 'departmentId')
    if (body.department !== undefined || body.departmentName !== undefined) {
      const departmentName = body.department ?? body.departmentName
      const department = await client.query(
        'SELECT id FROM departments WHERE LOWER(name)=LOWER($1) AND is_active=TRUE',
        [requiredText(departmentName, 'department', 100)],
      )
      if (!department.rowCount) throw new HttpError(400, 'The selected department does not exist.')
      doctorFields.department_id = department.rows[0].id
    }

    const userFields: Record<string, unknown> = {}
    for (const [field, column] of [['firstName', 'first_name'], ['lastName', 'last_name'], ['phone', 'phone'], ['email', 'email']] as const) {
      if (body[field] !== undefined) userFields[column] = field === 'phone'
        ? optionalText(body[field], field, 32)
        : requiredText(body[field], field, field === 'email' ? 254 : 100)
    }
    if (body.departmentId !== undefined) {
      const department = await client.query('SELECT id FROM departments WHERE id = $1 AND is_active = TRUE', [doctorFields.department_id])
      if (!department.rowCount) throw new HttpError(400, 'The selected department does not exist.')
    }
    if (Object.keys(doctorFields).length) {
      const columns = Object.keys(doctorFields)
      await client.query(
        `UPDATE doctors SET ${columns.map((column, index) => `${column} = $${index + 1}`).join(', ')}, updated_at = NOW()
         WHERE id = $${columns.length + 1}`,
        [...Object.values(doctorFields), id],
      )
    }
    if (Object.keys(userFields).length) {
      const columns = Object.keys(userFields)
      await client.query(
        `UPDATE users SET ${columns.map((column, index) => `${column} = $${index + 1}`).join(', ')}, updated_at = NOW()
         WHERE id = $${columns.length + 1}`,
        [...Object.values(userFields), existing.rows[0].user_id],
      )
    }
    const result = await client.query(
      `SELECT d.*, u.email, u.first_name, u.last_name, u.phone, dep.name AS department_name
       FROM doctors d JOIN users u ON u.id = d.user_id JOIN departments dep ON dep.id = d.department_id
       WHERE d.id = $1`,
      [id],
    )
    await client.query('COMMIT')
    sendData(response, camelize(result.rows[0]))
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
})

export const deactivateDoctor = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const result = await pool.query(
    `UPDATE users SET is_active = FALSE, updated_at = NOW()
     WHERE id = (SELECT user_id FROM doctors WHERE id = $1) RETURNING id`,
    [id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Doctor not found.')
  response.status(204).end()
})

export const doctorStats = asyncHandler(async (_request: Request, response: Response) => {
  const [counts, byDepartment, activity] = await Promise.all([
    pool.query(
      `SELECT COUNT(*) AS total,
        COUNT(*) FILTER (WHERE availability = 'available') AS available,
        COUNT(DISTINCT specialization) AS specialties,
        COUNT(DISTINCT department_id) AS departments
       FROM doctors d JOIN users u ON u.id = d.user_id WHERE u.is_active = TRUE`,
    ),
    pool.query(
      `SELECT dep.name AS department, COUNT(u.id) AS count FROM departments dep
       LEFT JOIN doctors d ON d.department_id = dep.id
       LEFT JOIN users u ON u.id = d.user_id AND u.is_active = TRUE
       WHERE dep.is_active = TRUE GROUP BY dep.id ORDER BY dep.name`,
    ),
    pool.query(
      `SELECT TO_CHAR(DATE_TRUNC('day', scheduled_at), 'Dy') AS day, COUNT(*) AS count
       FROM appointments WHERE scheduled_at >= CURRENT_DATE - INTERVAL '6 days'
       GROUP BY DATE_TRUNC('day', scheduled_at) ORDER BY DATE_TRUNC('day', scheduled_at)`,
    ),
  ])
  sendData(response, {
    counts: camelize(counts.rows[0]),
    byDepartment: byDepartment.rows.map(camelize),
    weeklyAppointments: activity.rows.map(camelize),
  })
})