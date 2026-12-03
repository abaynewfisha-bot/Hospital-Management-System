import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import type { Request, Response } from 'express'
import type { PoolClient } from 'pg'
import { pool } from '../config/database'
import { listNurses } from '../models/nurseModel'
import { asyncHandler, bodyObject, camelize, numericId, optionalText, pagination, requiredText, sendData } from '../utils/http'
import { HttpError } from '../utils/http'

const shifts = ['day', 'evening', 'night'] as const
const availabilities = ['available', 'on_leave', 'off_duty'] as const

function normalizeShift(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'shiftPeriod is required.')
  const shift = value.toLowerCase().replace(/[\s-]+/g, '_').replace('_shift', '')
  if (!shifts.includes(shift as typeof shifts[number])) throw new HttpError(400, 'shiftPeriod must be day, evening, or night.')
  return shift
}

function normalizeAvailability(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'availability is required.')
  const availability = value.toLowerCase().replace(/[\s-]+/g, '_')
  if (!availabilities.includes(availability as typeof availabilities[number])) {
    throw new HttpError(400, 'availability must be available, on_leave, or off_duty.')
  }
  return availability
}

async function selectedDepartment(client: PoolClient, body: Record<string, unknown>, fallback?: number) {
  if (body.departmentId === undefined && body.department === undefined && fallback) return fallback
  const query = body.departmentId !== undefined
    ? await client.query('SELECT id FROM departments WHERE id = $1 AND is_active = TRUE', [numericId(body.departmentId, 'departmentId')])
    : await client.query('SELECT id FROM departments WHERE LOWER(name) = LOWER($1) AND is_active = TRUE', [requiredText(body.department, 'department', 100)])
  if (!query.rowCount) throw new HttpError(400, 'The selected department does not exist.')
  return Number(query.rows[0].id)
}

export const listNursesHandler = asyncHandler(async (request: Request, response: Response) => {
  const { limit, offset } = pagination(request)
  let availability: string | null = null
  if (typeof request.query.availability === 'string') availability = normalizeAvailability(request.query.availability)
  const result = await listNurses({
    search: typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 120) : '',
    availability,
    limit,
    offset,
  })
  sendData(response, result.rows.map(camelize))
})

export const createNurse = asyncHandler(async (request: Request, response: Response) => {
  const body = bodyObject(request.body)
  const password = requiredText(body.password, 'password', 200)
  if (password.length < 10) throw new HttpError(400, 'password must contain at least 10 characters.')
  const experience = Number(body.experienceYears ?? body.experience ?? 0)
  if (!Number.isInteger(experience) || experience < 0 || experience > 80) throw new HttpError(400, 'experienceYears must be an integer from 0 to 80.')
  const qualifications = Array.isArray(body.qualifications)
    ? body.qualifications.map((item) => requiredText(item, 'qualification', 160))
    : body.qualification === undefined ? [] : [requiredText(body.qualification, 'qualification', 160)]
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const departmentId = await selectedDepartment(client, body)
    const user = await client.query(
      `INSERT INTO users (email, password_hash, role, first_name, last_name, phone)
       VALUES ($1,$2,'nurse',$3,$4,$5) RETURNING id`,
      [
        requiredText(body.email, 'email', 254).toLowerCase(),
        await bcrypt.hash(password, 12),
        requiredText(body.firstName, 'firstName', 100),
        requiredText(body.lastName, 'lastName', 100),
        optionalText(body.phone, 'phone', 32),
      ],
    )
    const nurse = await client.query(
      `INSERT INTO nurses
       (user_id,nurse_code,department_id,gender,qualifications,experience_years,shift_period,availability)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        user.rows[0].id,
        typeof body.nurseCode === 'string' && body.nurseCode.trim()
          ? body.nurseCode.trim()
          : `NR-${randomUUID().slice(0, 8).toUpperCase()}`,
        departmentId,
        typeof body.gender === 'string' ? body.gender.toLowerCase() : 'prefer_not_to_say',
        qualifications,
        experience,
        body.shiftPeriod === undefined ? 'day' : normalizeShift(body.shiftPeriod),
        body.availability === undefined ? 'available' : normalizeAvailability(body.availability),
      ],
    )
    await client.query('COMMIT')
    sendData(response, camelize({ ...nurse.rows[0], user_id: user.rows[0].id }), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
})

export const updateNurse = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const body = bodyObject(request.body)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const existing = await client.query('SELECT user_id, department_id FROM nurses WHERE id = $1 FOR UPDATE', [id])
    if (!existing.rowCount) throw new HttpError(404, 'Nurse not found.')
    const values: Record<string, unknown> = {}
    if (body.departmentId !== undefined || body.department !== undefined) values.department_id = await selectedDepartment(client, body)
    if (body.gender !== undefined) values.gender = requiredText(body.gender, 'gender', 30).toLowerCase()
    if (body.qualifications !== undefined) {
      if (!Array.isArray(body.qualifications)) throw new HttpError(400, 'qualifications must be an array of strings.')
      values.qualifications = body.qualifications.map((item) => requiredText(item, 'qualification', 160))
    } else if (body.qualification !== undefined) {
      values.qualifications = [requiredText(body.qualification, 'qualification', 160)]
    }
    if (body.experienceYears !== undefined) values.experience_years = Number(body.experienceYears)
    if (body.shiftPeriod !== undefined) values.shift_period = normalizeShift(body.shiftPeriod)
    if (body.availability !== undefined) values.availability = normalizeAvailability(body.availability)
    const userValues: Record<string, unknown> = {}
    for (const [field, column] of [['firstName', 'first_name'], ['lastName', 'last_name'], ['email', 'email'], ['phone', 'phone']] as const) {
      if (body[field] !== undefined) userValues[column] = field === 'phone'
        ? optionalText(body[field], field, 32)
        : requiredText(body[field], field, field === 'email' ? 254 : 100)
    }
    if (Object.keys(values).length) {
      if (values.experience_years !== undefined && (!Number.isInteger(values.experience_years) || Number(values.experience_years) < 0 || Number(values.experience_years) > 80)) {
        throw new HttpError(400, 'experienceYears must be an integer from 0 to 80.')
      }
      const columns = Object.keys(values)
      await client.query(
        `UPDATE nurses SET ${columns.map((column, index) => `${column} = $${index + 1}`).join(', ')}, updated_at = NOW()
         WHERE id = $${columns.length + 1}`,
        [...Object.values(values), id],
      )
    }
    if (Object.keys(userValues).length) {
      const columns = Object.keys(userValues)
      await client.query(
        `UPDATE users SET ${columns.map((column, index) => `${column} = $${index + 1}`).join(', ')}, updated_at = NOW()
         WHERE id = $${columns.length + 1}`,
        [...Object.values(userValues), existing.rows[0].user_id],
      )
    }
    const nurse = await client.query(
      `SELECT n.*, u.email,u.first_name,u.last_name,u.phone,dep.name AS department_name
       FROM nurses n JOIN users u ON u.id=n.user_id JOIN departments dep ON dep.id=n.department_id
       WHERE n.id=$1`,
      [id],
    )
    await client.query('COMMIT')
    sendData(response, camelize(nurse.rows[0]))
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
})

export const deactivateNurse = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const result = await pool.query(
    `UPDATE users SET is_active = FALSE, updated_at = NOW()
     WHERE id = (SELECT user_id FROM nurses WHERE id = $1) RETURNING id`,
    [id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Nurse not found.')
  response.status(204).end()
})

export const manageNurseShifts = asyncHandler(async (request: Request, response: Response) => {
  const nurseId = numericId(request.params.id, 'nurseId')
  if (request.method === 'GET') {
    const shiftsResult = await pool.query(
      `SELECT s.*, d.name AS department_name FROM nurse_shifts s
       JOIN departments d ON d.id=s.department_id
       WHERE s.nurse_id=$1 ORDER BY s.starts_at DESC LIMIT 100`,
      [nurseId],
    )
    sendData(response, shiftsResult.rows.map(camelize))
    return
  }
  const body = bodyObject(request.body)
  const departmentId = numericId(body.departmentId, 'departmentId')
  const start = requiredText(body.startsAt, 'startsAt', 50)
  const end = requiredText(body.endsAt, 'endsAt', 50)
  const shiftPeriod = normalizeShift(body.shiftPeriod)
  const result = await pool.query(
    `INSERT INTO nurse_shifts (nurse_id,department_id,shift_period,starts_at,ends_at,created_by)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [nurseId, departmentId, shiftPeriod, start, end, request.user!.id],
  )
  sendData(response, camelize(result.rows[0]), 201)
})

export const listNurseAssignments = asyncHandler(async (request: Request, response: Response) => {
  const result = await pool.query(
    `SELECT a.*, n.nurse_code, u.first_name AS nurse_first_name, u.last_name AS nurse_last_name,
            p.patient_number, p.first_name AS patient_first_name, p.last_name AS patient_last_name,
            d.name AS department_name
     FROM nurse_assignments a JOIN nurses n ON n.id=a.nurse_id
     JOIN users u ON u.id=n.user_id JOIN departments d ON d.id=a.department_id
     LEFT JOIN patients p ON p.id=a.patient_id
     WHERE a.ends_at IS NULL OR a.ends_at > NOW()
     ORDER BY a.starts_at DESC LIMIT 200`,
  )
  sendData(response, result.rows.map(camelize))
})

export const createNurseAssignment = asyncHandler(async (request: Request, response: Response) => {
  const body = bodyObject(request.body)
  const result = await pool.query(
    `INSERT INTO nurse_assignments (nurse_id,department_id,patient_id,ward,room,assigned_by)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [
      numericId(body.nurseId, 'nurseId'),
      numericId(body.departmentId, 'departmentId'),
      body.patientId === undefined || body.patientId === null ? null : numericId(body.patientId, 'patientId'),
      optionalText(body.ward, 'ward', 100),
      optionalText(body.room, 'room', 40),
      request.user!.id,
    ],
  )
  sendData(response, camelize(result.rows[0]), 201)
})

export const endNurseAssignment = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.assignmentId)
  const result = await pool.query(
    'UPDATE nurse_assignments SET ends_at = NOW() WHERE id = $1 AND ends_at IS NULL RETURNING *',
    [id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Active nurse assignment not found.')
  sendData(response, camelize(result.rows[0]))
})