import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { Router } from 'express'
import { pool } from '../config/database'
import { requireRoles } from '../middleware/roleMiddleware'
import type { UserRole } from '../middleware/authMiddleware'
import { asyncHandler, bodyObject, camelize, numericId, optionalText, pagination, requiredText, sendData } from '../utils/http'
import { HttpError } from '../utils/http'

const router = Router()
const validRoles: UserRole[] = ['admin', 'receptionist', 'doctor', 'nurse', 'pharmacist', 'lab_technician', 'accountant']

router.get('/departments', asyncHandler(async (_request, response) => {
  const result = await pool.query(
    'SELECT * FROM departments WHERE is_active=TRUE ORDER BY name',
  )
  sendData(response, result.rows.map(camelize))
}))

router.post('/departments', requireRoles('admin'), asyncHandler(async (request, response) => {
  const body = bodyObject(request.body)
  const result = await pool.query(
    `INSERT INTO departments (code,name,description) VALUES ($1,$2,$3) RETURNING *`,
    [
      requiredText(body.code, 'code', 24).toUpperCase(),
      requiredText(body.name, 'name', 100),
      optionalText(body.description, 'description', 2000),
    ],
  )
  sendData(response, camelize(result.rows[0]), 201)
}))

router.patch('/departments/:id', requireRoles('admin'), asyncHandler(async (request, response) => {
  const id = numericId(request.params.id)
  const body = bodyObject(request.body)
  const values: Record<string, unknown> = {}
  if (body.code !== undefined) values.code = requiredText(body.code, 'code', 24).toUpperCase()
  if (body.name !== undefined) values.name = requiredText(body.name, 'name', 100)
  if (body.description !== undefined) values.description = optionalText(body.description, 'description', 2000)
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') throw new HttpError(400, 'isActive must be a boolean.')
    values.is_active = body.isActive
  }
  const columns = Object.keys(values)
  if (!columns.length) throw new HttpError(400, 'Provide a department field to update.')
  const result = await pool.query(
    `UPDATE departments SET ${columns.map((column, index) => `${column}=$${index + 1}`).join(', ')},
     updated_at=NOW() WHERE id=$${columns.length + 1} RETURNING *`,
    [...Object.values(values), id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Department not found.')
  sendData(response, camelize(result.rows[0]))
}))

router.get('/users', requireRoles('admin'), asyncHandler(async (request, response) => {
  const { limit, offset } = pagination(request)
  const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 120) : ''
  const result = await pool.query(
    `SELECT id,email,role,first_name,last_name,phone,is_active,last_login_at,created_at
     FROM users WHERE ($1='' OR email ILIKE '%'||$1||'%' OR first_name ILIKE '%'||$1||'%'
       OR last_name ILIKE '%'||$1||'%') ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
    [search, limit, offset],
  )
  sendData(response, result.rows.map(camelize))
}))

router.post('/users', requireRoles('admin'), asyncHandler(async (request, response) => {
  const body = bodyObject(request.body)
  const role = requiredText(body.role, 'role', 32) as UserRole
  if (!validRoles.includes(role) || role === 'doctor' || role === 'nurse') {
    throw new HttpError(400, 'Create doctor and nurse accounts from their staff management pages.')
  }
  const password = requiredText(body.password, 'password', 200)
  if (password.length < 10) throw new HttpError(400, 'password must contain at least 10 characters.')
  const result = await pool.query(
    `INSERT INTO users (email,password_hash,role,first_name,last_name,phone)
     VALUES ($1,$2,$3,$4,$5,$6)
     RETURNING id,email,role,first_name,last_name,phone,is_active,created_at`,
    [
      requiredText(body.email, 'email', 254).toLowerCase(),
      await bcrypt.hash(password, 12),
      role,
      requiredText(body.firstName, 'firstName', 100),
      requiredText(body.lastName, 'lastName', 100),
      optionalText(body.phone, 'phone', 32),
    ],
  )
  sendData(response, camelize(result.rows[0]), 201)
}))

router.patch('/users/:id', requireRoles('admin'), asyncHandler(async (request, response) => {
  const id = numericId(request.params.id)
  if (id === request.user!.id && request.body?.isActive === false) {
    throw new HttpError(400, 'You cannot deactivate your own account.')
  }
  const body = bodyObject(request.body)
  const values: Record<string, unknown> = {}
  if (body.email !== undefined) values.email = requiredText(body.email, 'email', 254).toLowerCase()
  if (body.firstName !== undefined) values.first_name = requiredText(body.firstName, 'firstName', 100)
  if (body.lastName !== undefined) values.last_name = requiredText(body.lastName, 'lastName', 100)
  if (body.phone !== undefined) values.phone = optionalText(body.phone, 'phone', 32)
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') throw new HttpError(400, 'isActive must be a boolean.')
    values.is_active = body.isActive
  }
  if (body.password !== undefined) {
    const password = requiredText(body.password, 'password', 200)
    if (password.length < 10) throw new HttpError(400, 'password must contain at least 10 characters.')
    values.password_hash = await bcrypt.hash(password, 12)
  }
  const columns = Object.keys(values)
  if (!columns.length) throw new HttpError(400, 'Provide a user field to update.')
  const result = await pool.query(
    `UPDATE users SET ${columns.map((column, index) => `${column}=$${index + 1}`).join(', ')},
     updated_at=NOW() WHERE id=$${columns.length + 1}
     RETURNING id,email,role,first_name,last_name,phone,is_active,last_login_at,created_at`,
    [...Object.values(values), id],
  )
  if (!result.rowCount) throw new HttpError(404, 'User not found.')
  sendData(response, camelize(result.rows[0]))
}))

router.get('/dashboard', requireRoles('admin', 'receptionist', 'doctor', 'nurse', 'pharmacist', 'lab_technician', 'accountant'), asyncHandler(async (request, response) => {
  const doctorId = request.user?.role === 'doctor'
    ? Number((await pool.query('SELECT id FROM doctors WHERE user_id=$1', [request.user.id])).rows[0]?.id ?? 0)
    : null
  const [patientCount, todayAppointments, pendingLabs, pendingPrescriptions, unpaidInvoices, lowStock, recentAppointments] = await Promise.all([
    pool.query('SELECT COUNT(*) AS count FROM patients WHERE is_active=TRUE'),
    pool.query(
      `SELECT COUNT(*) AS count FROM appointments
       WHERE scheduled_at::date=CURRENT_DATE AND status NOT IN ('cancelled','no_show')
       AND ($1::bigint IS NULL OR doctor_id=$1)`,
      [doctorId],
    ),
    pool.query(`SELECT COUNT(*) AS count FROM lab_orders WHERE status IN ('requested','collected','in_progress')`),
    pool.query(`SELECT COUNT(*) AS count FROM prescriptions WHERE status IN ('pending','ready')`),
    pool.query(`SELECT COUNT(*) AS count FROM invoices WHERE status IN ('draft','pending','issued','partially_paid')`),
    pool.query(
      `SELECT COUNT(*) AS count FROM (
        SELECT m.id FROM medicines m LEFT JOIN medicine_batches b
          ON b.medicine_id=m.id AND (b.expires_on IS NULL OR b.expires_on>=CURRENT_DATE)
        WHERE m.is_active=TRUE GROUP BY m.id,m.reorder_level
        HAVING COALESCE(SUM(b.quantity_on_hand),0)<=m.reorder_level
      ) low`,
    ),
    pool.query(
      `SELECT a.id,a.appointment_number,a.scheduled_at,a.status,a.visit_type,
              p.patient_number,p.first_name AS patient_first_name,p.last_name AS patient_last_name,
              u.first_name AS doctor_first_name,u.last_name AS doctor_last_name
       FROM appointments a JOIN patients p ON p.id=a.patient_id
       JOIN doctors d ON d.id=a.doctor_id JOIN users u ON u.id=d.user_id
       WHERE ($1::bigint IS NULL OR a.doctor_id=$1)
       ORDER BY a.scheduled_at DESC LIMIT 8`,
      [doctorId],
    ),
  ])
  sendData(response, {
    patients: Number(patientCount.rows[0].count),
    appointmentsToday: Number(todayAppointments.rows[0].count),
    pendingLabOrders: Number(pendingLabs.rows[0].count),
    pendingPrescriptions: Number(pendingPrescriptions.rows[0].count),
    unpaidInvoices: Number(unpaidInvoices.rows[0].count),
    lowStockMedicines: Number(lowStock.rows[0].count),
    recentAppointments: recentAppointments.rows.map(camelize),
  })
}))

router.get('/reports/summary', requireRoles('admin', 'accountant', 'receptionist'), asyncHandler(async (request, response) => {
  const from = typeof request.query.from === 'string' ? request.query.from : new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10)
  const to = typeof request.query.to === 'string' ? request.query.to : new Date().toISOString().slice(0, 10)
  const [patientStats, appointmentStats, financeStats, departmentStats, dailyFinance] = await Promise.all([
    pool.query(
      `SELECT COUNT(*) AS total,
        COUNT(*) FILTER (WHERE registered_at::date BETWEEN $1::date AND $2::date) AS new_patients
       FROM patients WHERE is_active=TRUE`,
      [from, to],
    ),
    pool.query(
      `SELECT COUNT(*) AS total,
        COUNT(*) FILTER (WHERE status='completed') AS completed,
        COUNT(*) FILTER (WHERE status='cancelled') AS cancelled,
        COUNT(*) FILTER (WHERE status='no_show') AS no_shows
       FROM appointments WHERE scheduled_at::date BETWEEN $1::date AND $2::date`,
      [from, to],
    ),
    pool.query(
      `SELECT COALESCE(SUM(total_amount),0) AS billed,
        COALESCE(SUM(total_amount) FILTER (WHERE status='paid'),0) AS paid,
        COALESCE(SUM(total_amount) FILTER (WHERE status IN ('issued','partially_paid')),0) AS outstanding
       FROM invoices WHERE created_at::date BETWEEN $1::date AND $2::date AND status<>'void'`,
      [from, to],
    ),
    pool.query(
      `SELECT dep.name AS department,COUNT(a.id) AS appointments
       FROM departments dep LEFT JOIN appointments a ON a.department_id=dep.id
        AND a.scheduled_at::date BETWEEN $1::date AND $2::date
       WHERE dep.is_active=TRUE GROUP BY dep.id ORDER BY appointments DESC,dep.name`,
      [from, to],
    ),
    pool.query(
      `SELECT created_at::date AS date,COALESCE(SUM(total_amount),0) AS billed
       FROM invoices WHERE created_at::date BETWEEN $1::date AND $2::date AND status<>'void'
       GROUP BY created_at::date ORDER BY date`,
      [from, to],
    ),
  ])
  sendData(response, {
    period: { from, to },
    patients: camelize(patientStats.rows[0]),
    appointments: camelize(appointmentStats.rows[0]),
    finance: camelize(financeStats.rows[0]),
    byDepartment: departmentStats.rows.map(camelize),
    dailyFinance: dailyFinance.rows.map(camelize),
  })
}))

router.get('/search', requireRoles('admin', 'receptionist', 'doctor', 'nurse'), asyncHandler(async (request, response) => {
  const search = typeof request.query.q === 'string' ? request.query.q.trim().slice(0, 100) : ''
  if (search.length < 2) throw new HttpError(400, 'q must contain at least two characters.')
  const [patients, doctors, appointments] = await Promise.all([
    pool.query(
      `SELECT id,patient_number,first_name,last_name,phone FROM patients
       WHERE is_active=TRUE AND (patient_number ILIKE '%'||$1||'%' OR first_name ILIKE '%'||$1||'%' OR last_name ILIKE '%'||$1||'%' OR phone ILIKE '%'||$1||'%')
       ORDER BY last_name,first_name LIMIT 10`,
      [search],
    ),
    pool.query(
      `SELECT d.id,d.doctor_code,u.first_name,u.last_name,d.specialization
       FROM doctors d JOIN users u ON u.id=d.user_id WHERE u.is_active=TRUE
       AND (u.first_name ILIKE '%'||$1||'%' OR u.last_name ILIKE '%'||$1||'%' OR d.specialization ILIKE '%'||$1||'%')
       ORDER BY u.last_name LIMIT 10`,
      [search],
    ),
    pool.query(
      `SELECT id,appointment_number,scheduled_at,status FROM appointments
       WHERE appointment_number ILIKE '%'||$1||'%' ORDER BY scheduled_at DESC LIMIT 10`,
      [search],
    ),
  ])
  sendData(response, {
    patients: patients.rows.map(camelize),
    doctors: doctors.rows.map(camelize),
    appointments: appointments.rows.map(camelize),
  })
}))

router.get('/settings', requireRoles('admin'), asyncHandler(async (_request, response) => {
  const result = await pool.query(
    `SELECT setting_key,setting_value,updated_by,updated_at FROM system_settings ORDER BY setting_key`,
  )
  sendData(response, result.rows.map(camelize))
}))

router.put('/settings/:key', requireRoles('admin'), asyncHandler(async (request, response) => {
  const key = requiredText(request.params.key, 'key', 120)
  const body = bodyObject(request.body)
  if (!Object.prototype.hasOwnProperty.call(body, 'value')) throw new HttpError(400, 'value is required.')
  const result = await pool.query(
    `INSERT INTO system_settings (setting_key,setting_value,updated_by)
     VALUES ($1,$2::jsonb,$3)
     ON CONFLICT (setting_key) DO UPDATE SET setting_value=EXCLUDED.setting_value,
       updated_by=EXCLUDED.updated_by,updated_at=NOW()
     RETURNING *`,
    [key, JSON.stringify(body.value), request.user!.id],
  )
  sendData(response, camelize(result.rows[0]))
}))

router.get('/notifications', asyncHandler(async (request, response) => {
  const { limit, offset } = pagination(request)
  const result = await pool.query(
    `SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
    [request.user!.id, limit, offset],
  )
  sendData(response, result.rows.map(camelize))
}))

router.patch('/notifications/:id/read', asyncHandler(async (request, response) => {
  const id = numericId(request.params.id)
  const result = await pool.query(
    `UPDATE notifications SET read_at=COALESCE(read_at,NOW())
     WHERE id=$1 AND user_id=$2 RETURNING *`,
    [id, request.user!.id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Notification not found.')
  sendData(response, camelize(result.rows[0]))
}))

router.get('/messages', asyncHandler(async (request, response) => {
  const result = await pool.query(
    `SELECT m.*,s.first_name AS sender_first_name,s.last_name AS sender_last_name,
            r.first_name AS recipient_first_name,r.last_name AS recipient_last_name
     FROM messages m JOIN users s ON s.id=m.sender_id JOIN users r ON r.id=m.recipient_id
     WHERE m.sender_id=$1 OR m.recipient_id=$1 ORDER BY m.created_at DESC LIMIT 100`,
    [request.user!.id],
  )
  sendData(response, result.rows.map(camelize))
}))

router.post('/messages', asyncHandler(async (request, response) => {
  const body = bodyObject(request.body)
  const recipientId = numericId(body.recipientId, 'recipientId')
  if (recipientId === request.user!.id) throw new HttpError(400, 'You cannot send a message to yourself.')
  const result = await pool.query(
    `INSERT INTO messages (sender_id,recipient_id,subject,body)
     SELECT $1,id,$3,$4 FROM users WHERE id=$2 AND is_active=TRUE RETURNING *`,
    [
      request.user!.id,
      recipientId,
      optionalText(body.subject, 'subject', 180),
      requiredText(body.body, 'body', 10000),
    ],
  )
  if (!result.rowCount) throw new HttpError(404, 'Active recipient not found.')
  sendData(response, camelize(result.rows[0]), 201)
}))

router.patch('/messages/:id/read', asyncHandler(async (request, response) => {
  const result = await pool.query(
    `UPDATE messages SET read_at=COALESCE(read_at,NOW())
     WHERE id=$1 AND recipient_id=$2 RETURNING *`,
    [numericId(request.params.id), request.user!.id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Message not found.')
  sendData(response, camelize(result.rows[0]))
}))

router.get('/medicines', requireRoles('admin', 'doctor', 'pharmacist'), asyncHandler(async (request, response) => {
  const { limit, offset } = pagination(request)
  const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 120) : ''
  const result = await pool.query(
    `SELECT m.*,COALESCE(SUM(b.quantity_on_hand) FILTER
       (WHERE b.expires_on IS NULL OR b.expires_on>=CURRENT_DATE),0)::int AS stock_on_hand,
       MIN(b.expires_on) FILTER (WHERE b.quantity_on_hand>0 AND b.expires_on>=CURRENT_DATE) AS next_expiry
     FROM medicines m LEFT JOIN medicine_batches b ON b.medicine_id=m.id
     WHERE m.is_active=TRUE AND ($1='' OR m.name ILIKE '%'||$1||'%'
       OR m.generic_name ILIKE '%'||$1||'%' OR m.sku ILIKE '%'||$1||'%'
       OR m.category ILIKE '%'||$1||'%')
     GROUP BY m.id ORDER BY m.name LIMIT $2 OFFSET $3`,
    [search, limit, offset],
  )
  sendData(response, result.rows.map(camelize))
}))

router.post('/medicines', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const body = bodyObject(request.body)
  const reorderLevel = Number(body.reorderLevel ?? 0)
  if (!Number.isInteger(reorderLevel) || reorderLevel < 0) throw new HttpError(400, 'reorderLevel must be a non-negative integer.')
  const result = await pool.query(
    `INSERT INTO medicines (sku,name,generic_name,category,dosage_form,strength,unit,reorder_level)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [
      requiredText(body.sku, 'sku', 64),
      requiredText(body.name, 'name', 200),
      optionalText(body.genericName, 'genericName', 200),
      requiredText(body.category, 'category', 100),
      optionalText(body.dosageForm, 'dosageForm', 80),
      optionalText(body.strength, 'strength', 80),
      requiredText(body.unit, 'unit', 40),
      reorderLevel,
    ],
  )
  sendData(response, camelize(result.rows[0]), 201)
}))

router.patch('/medicines/:id', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const id = numericId(request.params.id)
  const body = bodyObject(request.body)
  const values: Record<string, unknown> = {}
  const map: Record<string, string> = {
    sku: 'sku',
    name: 'name',
    genericName: 'generic_name',
    category: 'category',
    dosageForm: 'dosage_form',
    strength: 'strength',
    unit: 'unit',
    reorderLevel: 'reorder_level',
  }
  for (const [field, column] of Object.entries(map)) {
    if (body[field] !== undefined) values[column] = ['genericName', 'dosageForm', 'strength'].includes(field)
      ? optionalText(body[field], field, 200)
      : body[field]
  }
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') throw new HttpError(400, 'isActive must be a boolean.')
    values.is_active = body.isActive
  }
  const columns = Object.keys(values)
  if (!columns.length) throw new HttpError(400, 'Provide a medicine field to update.')
  const result = await pool.query(
    `UPDATE medicines SET ${columns.map((column, index) => `${column}=$${index + 1}`).join(', ')},
     updated_at=NOW() WHERE id=$${columns.length + 1} RETURNING *`,
    [...Object.values(values), id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Medicine not found.')
  sendData(response, camelize(result.rows[0]))
}))

router.get('/inventory/summary', requireRoles('admin', 'pharmacist'), asyncHandler(async (_request, response) => {
  const result = await pool.query(
    `SELECT COUNT(*) AS medicine_count,
      COUNT(*) FILTER (WHERE stock<=reorder_level) AS low_stock_count,
      COALESCE(SUM(stock),0)::int AS total_units,
      COUNT(*) FILTER (WHERE expiring_count>0) AS expiring_medicine_count
     FROM (
       SELECT m.id,m.reorder_level,
         COALESCE(SUM(b.quantity_on_hand) FILTER (WHERE b.expires_on IS NULL OR b.expires_on>=CURRENT_DATE),0)::int AS stock,
         COUNT(b.id) FILTER (WHERE b.quantity_on_hand>0 AND b.expires_on BETWEEN CURRENT_DATE AND CURRENT_DATE+INTERVAL '30 days') AS expiring_count
       FROM medicines m LEFT JOIN medicine_batches b ON b.medicine_id=m.id
       WHERE m.is_active=TRUE GROUP BY m.id
     ) inventory`,
  )
  sendData(response, camelize(result.rows[0]))
}))

router.get('/inventory/batches', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const { limit, offset } = pagination(request)
  const medicineId = typeof request.query.medicineId === 'string' ? numericId(request.query.medicineId, 'medicineId') : null
  const result = await pool.query(
    `SELECT b.*,m.sku,m.name AS medicine_name,m.unit
     FROM medicine_batches b JOIN medicines m ON m.id=b.medicine_id
     WHERE ($1::bigint IS NULL OR b.medicine_id=$1)
     ORDER BY b.expires_on NULLS LAST,b.received_at DESC LIMIT $2 OFFSET $3`,
    [medicineId, limit, offset],
  )
  sendData(response, result.rows.map(camelize))
}))

router.post('/inventory/batches', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const body = bodyObject(request.body)
  const medicineId = numericId(body.medicineId, 'medicineId')
  const quantity = Number(body.quantity)
  const unitCost = Number(body.unitCost ?? 0)
  if (!Number.isInteger(quantity) || quantity <= 0) throw new HttpError(400, 'quantity must be a positive integer.')
  if (!Number.isFinite(unitCost) || unitCost < 0) throw new HttpError(400, 'unitCost cannot be negative.')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const batch = await client.query(
      `INSERT INTO medicine_batches (medicine_id,batch_number,supplier_name,quantity_on_hand,unit_cost,expires_on)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [
        medicineId, requiredText(body.batchNumber, 'batchNumber', 80),
        optionalText(body.supplierName, 'supplierName', 200), quantity, unitCost, body.expiresOn ?? null,
      ],
    )
    await client.query(
      `INSERT INTO inventory_transactions
       (medicine_id,batch_id,transaction_type,quantity_change,reference_number,notes,performed_by)
       VALUES ($1,$2,'purchase',$3,$4,$5,$6)`,
      [medicineId, batch.rows[0].id, quantity, batch.rows[0].batch_number, optionalText(body.notes, 'notes', 2000), request.user!.id],
    )
    await client.query('COMMIT')
    sendData(response, camelize(batch.rows[0]), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

router.patch('/inventory/batches/:id/adjust', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const batchId = numericId(request.params.id)
  const body = bodyObject(request.body)
  const quantityChange = Number(body.quantityChange)
  if (!Number.isInteger(quantityChange) || quantityChange === 0) throw new HttpError(400, 'quantityChange must be a non-zero integer.')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const batch = await client.query(
      'SELECT id,medicine_id,quantity_on_hand,batch_number FROM medicine_batches WHERE id=$1 FOR UPDATE',
      [batchId],
    )
    if (!batch.rowCount) throw new HttpError(404, 'Inventory batch not found.')
    const nextQuantity = Number(batch.rows[0].quantity_on_hand) + quantityChange
    if (nextQuantity < 0) throw new HttpError(409, 'Stock adjustment would make inventory negative.')
    await client.query('UPDATE medicine_batches SET quantity_on_hand=$1 WHERE id=$2', [nextQuantity, batchId])
    await client.query(
      `INSERT INTO inventory_transactions
       (medicine_id,batch_id,transaction_type,quantity_change,reference_number,notes,performed_by)
       VALUES ($1,$2,'adjustment',$3,$4,$5,$6)`,
      [
        batch.rows[0].medicine_id, batchId, quantityChange, batch.rows[0].batch_number,
        requiredText(body.notes, 'notes', 2000), request.user!.id,
      ],
    )
    const result = await client.query('SELECT * FROM medicine_batches WHERE id=$1', [batchId])
    await client.query('COMMIT')
    sendData(response, camelize(result.rows[0]))
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

router.get('/suppliers', requireRoles('admin', 'pharmacist'), asyncHandler(async (_request, response) => {
  const result = await pool.query('SELECT * FROM suppliers ORDER BY name')
  sendData(response, result.rows.map(camelize))
}))

router.post('/suppliers', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const body = bodyObject(request.body)
  const result = await pool.query(
    `INSERT INTO suppliers (supplier_code,name,contact_name,email,phone,address)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [
      typeof body.supplierCode === 'string' && body.supplierCode.trim()
        ? body.supplierCode.trim()
        : `SUP-${randomUUID().slice(0, 8).toUpperCase()}`,
      requiredText(body.name, 'name', 200),
      optionalText(body.contactName, 'contactName', 160),
      optionalText(body.email, 'email', 254),
      optionalText(body.phone, 'phone', 32),
      optionalText(body.address, 'address', 2000),
    ],
  )
  sendData(response, camelize(result.rows[0]), 201)
}))

router.patch('/suppliers/:id', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const id = numericId(request.params.id)
  const body = bodyObject(request.body)
  const values: Record<string, unknown> = {}
  const map: Record<string, string> = {
    name: 'name',
    contactName: 'contact_name',
    email: 'email',
    phone: 'phone',
    address: 'address',
  }
  for (const [field, column] of Object.entries(map)) {
    if (body[field] !== undefined) values[column] = field === 'name'
      ? requiredText(body[field], field, 200)
      : optionalText(body[field], field, 2000)
  }
  if (body.status !== undefined) {
    const status = requiredText(body.status, 'status', 24).toLowerCase()
    if (!['active', 'review', 'inactive'].includes(status)) throw new HttpError(400, 'Supplier status is not supported.')
    values.status = status
  }
  const columns = Object.keys(values)
  if (!columns.length) throw new HttpError(400, 'Provide a supplier field to update.')
  const result = await pool.query(
    `UPDATE suppliers SET ${columns.map((column, index) => `${column}=$${index + 1}`).join(', ')},
     updated_at=NOW() WHERE id=$${columns.length + 1} RETURNING *`,
    [...Object.values(values), id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Supplier not found.')
  sendData(response, camelize(result.rows[0]))
}))

router.get('/purchase-orders', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const { limit, offset } = pagination(request)
  const result = await pool.query(
    `SELECT po.*,s.supplier_code,s.name AS supplier_name,
            COUNT(poi.id)::int AS item_count,COALESCE(SUM(poi.line_total),0) AS total_amount
     FROM purchase_orders po JOIN suppliers s ON s.id=po.supplier_id
     LEFT JOIN purchase_order_items poi ON poi.purchase_order_id=po.id
     GROUP BY po.id,s.supplier_code,s.name ORDER BY po.ordered_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset],
  )
  sendData(response, result.rows.map(camelize))
}))

router.post('/purchase-orders', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const body = bodyObject(request.body)
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 100) {
    throw new HttpError(400, 'items must contain between 1 and 100 products.')
  }
  const items = body.items.map((item, index) => {
    const line = bodyObject(item)
    const quantity = Number(line.quantityOrdered)
    const unitCost = Number(line.unitCost)
    if (!Number.isInteger(quantity) || quantity <= 0) throw new HttpError(400, `items[${index}].quantityOrdered must be positive.`)
    if (!Number.isFinite(unitCost) || unitCost < 0) throw new HttpError(400, `items[${index}].unitCost cannot be negative.`)
    return { medicineId: numericId(line.medicineId, `items[${index}].medicineId`), quantity, unitCost }
  })
  const supplierId = numericId(body.supplierId, 'supplierId')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const supplier = await client.query('SELECT id FROM suppliers WHERE id=$1 AND status <> $2', [supplierId, 'inactive'])
    if (!supplier.rowCount) throw new HttpError(404, 'Active supplier not found.')
    const order = await client.query(
      `INSERT INTO purchase_orders (order_number,supplier_id,expected_at,notes,created_by)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [
        `PO-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 8).toUpperCase()}`,
        supplierId, body.expectedAt ?? null, optionalText(body.notes, 'notes', 5000), request.user!.id,
      ],
    )
    for (const item of items) {
      await client.query(
        'INSERT INTO purchase_order_items (purchase_order_id,medicine_id,quantity_ordered,unit_cost) VALUES ($1,$2,$3,$4)',
        [order.rows[0].id, item.medicineId, item.quantity, item.unitCost],
      )
    }
    await client.query('COMMIT')
    sendData(response, camelize(order.rows[0]), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

router.post('/purchase-orders/:id/receive', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const id = numericId(request.params.id)
  const body = bodyObject(request.body)
  if (!Array.isArray(body.items) || body.items.length === 0) throw new HttpError(400, 'items is required.')
  const receivedLines = body.items.map((item, index) => {
    const line = bodyObject(item)
    const quantity = Number(line.quantityReceived)
    if (!Number.isInteger(quantity) || quantity <= 0) throw new HttpError(400, `items[${index}].quantityReceived must be positive.`)
    return {
      id: numericId(line.purchaseOrderItemId, `items[${index}].purchaseOrderItemId`),
      quantity,
      batchNumber: requiredText(line.batchNumber, `items[${index}].batchNumber`, 80),
      expiresOn: line.expiresOn ?? null,
    }
  })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const order = await client.query(
      `SELECT po.*,s.name AS supplier_name FROM purchase_orders po
       JOIN suppliers s ON s.id=po.supplier_id
       WHERE po.id=$1 AND po.status IN ('pending','in_transit') FOR UPDATE`,
      [id],
    )
    if (!order.rowCount) throw new HttpError(409, 'Purchase order is not open for receiving.')

    for (const received of receivedLines) {
      const line = await client.query(
        `SELECT * FROM purchase_order_items WHERE id=$1 AND purchase_order_id=$2 FOR UPDATE`,
        [received.id, id],
      )
      if (!line.rowCount) throw new HttpError(404, 'Purchase order item not found.')
      const remaining = Number(line.rows[0].quantity_ordered) - Number(line.rows[0].quantity_received)
      if (received.quantity > remaining) throw new HttpError(409, 'Received quantity exceeds the remaining order quantity.')
      const batch = await client.query(
        `INSERT INTO medicine_batches
         (medicine_id,batch_number,supplier_name,quantity_on_hand,unit_cost,expires_on)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [
          line.rows[0].medicine_id, received.batchNumber, order.rows[0].supplier_name,
          received.quantity, line.rows[0].unit_cost, received.expiresOn,
        ],
      )
      await client.query(
        'UPDATE purchase_order_items SET quantity_received=quantity_received+$1 WHERE id=$2',
        [received.quantity, received.id],
      )
      await client.query(
        `INSERT INTO inventory_transactions
         (medicine_id,batch_id,transaction_type,quantity_change,reference_number,performed_by)
         VALUES ($1,$2,'purchase',$3,$4,$5)`,
        [line.rows[0].medicine_id, batch.rows[0].id, received.quantity, order.rows[0].order_number, request.user!.id],
      )
    }
    const outstanding = await client.query(
      `SELECT COUNT(*) AS count FROM purchase_order_items
       WHERE purchase_order_id=$1 AND quantity_received<quantity_ordered`,
      [id],
    )
    const status = Number(outstanding.rows[0].count) === 0 ? 'received' : 'in_transit'
    const result = await client.query(
      `UPDATE purchase_orders SET status=$1,
       received_at=CASE WHEN $1='received' THEN NOW() ELSE received_at END,
       updated_at=NOW() WHERE id=$2 RETURNING *`,
      [status, id],
    )
    await client.query('COMMIT')
    sendData(response, camelize(result.rows[0]))
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

router.get('/pharmacy/sales', requireRoles('admin', 'pharmacist', 'accountant'), asyncHandler(async (request, response) => {
  const { limit, offset } = pagination(request)
  const result = await pool.query(
    `SELECT s.*,COUNT(si.sale_id)::int AS item_count,COALESCE(SUM(si.line_total),0) AS total_amount,
            p.patient_number,p.first_name AS patient_first_name,p.last_name AS patient_last_name
     FROM pharmacy_sales s LEFT JOIN pharmacy_sale_items si ON si.sale_id=s.id
     LEFT JOIN patients p ON p.id=s.patient_id
     GROUP BY s.id,p.patient_number,p.first_name,p.last_name
     ORDER BY s.sold_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset],
  )
  sendData(response, result.rows.map(camelize))
}))

router.post('/pharmacy/sales', requireRoles('admin', 'pharmacist'), asyncHandler(async (request, response) => {
  const body = bodyObject(request.body)
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 100) {
    throw new HttpError(400, 'items must contain between 1 and 100 sale lines.')
  }
  const items = body.items.map((item, index) => {
    const line = bodyObject(item)
    const quantity = Number(line.quantity)
    const unitPrice = Number(line.unitPrice)
    if (!Number.isInteger(quantity) || quantity <= 0) throw new HttpError(400, `items[${index}].quantity must be positive.`)
    if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new HttpError(400, `items[${index}].unitPrice cannot be negative.`)
    return { batchId: numericId(line.batchId, `items[${index}].batchId`), quantity, unitPrice }
  })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const sale = await client.query(
      `INSERT INTO pharmacy_sales
       (sale_number,patient_id,customer_name,invoice_id,sold_by)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [
        `SALE-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 8).toUpperCase()}`,
        body.patientId === undefined || body.patientId === null ? null : numericId(body.patientId, 'patientId'),
        optionalText(body.customerName, 'customerName', 200),
        body.invoiceId === undefined || body.invoiceId === null ? null : numericId(body.invoiceId, 'invoiceId'),
        request.user!.id,
      ],
    )
    for (const item of items) {
      const batch = await client.query(
        'SELECT id,medicine_id,quantity_on_hand FROM medicine_batches WHERE id=$1 FOR UPDATE',
        [item.batchId],
      )
      if (!batch.rowCount) throw new HttpError(404, `Batch ${item.batchId} was not found.`)
      if (Number(batch.rows[0].quantity_on_hand) < item.quantity) throw new HttpError(409, `Insufficient stock in batch ${item.batchId}.`)
      await client.query(
        'INSERT INTO pharmacy_sale_items (sale_id,batch_id,quantity,unit_price) VALUES ($1,$2,$3,$4)',
        [sale.rows[0].id, item.batchId, item.quantity, item.unitPrice],
      )
      await client.query('UPDATE medicine_batches SET quantity_on_hand=quantity_on_hand-$1 WHERE id=$2', [item.quantity, item.batchId])
      await client.query(
        `INSERT INTO inventory_transactions
         (medicine_id,batch_id,transaction_type,quantity_change,reference_number,performed_by)
         VALUES ($1,$2,'sale',$3,$4,$5)`,
        [batch.rows[0].medicine_id, item.batchId, -item.quantity, sale.rows[0].sale_number, request.user!.id],
      )
    }
    await client.query('COMMIT')
    sendData(response, camelize(sale.rows[0]), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

router.get('/pharmacy/reports', requireRoles('admin', 'pharmacist', 'accountant'), asyncHandler(async (_request, response) => {
  const [sales, lowStock, expiring] = await Promise.all([
    pool.query(
      `SELECT COALESCE(SUM(si.line_total),0) AS revenue,COUNT(DISTINCT s.id) AS sales_count
       FROM pharmacy_sales s JOIN pharmacy_sale_items si ON si.sale_id=s.id
       WHERE s.status='completed' AND s.sold_at::date>=CURRENT_DATE-INTERVAL '29 days'`,
    ),
    pool.query(
      `SELECT m.id,m.sku,m.name,m.reorder_level,COALESCE(SUM(b.quantity_on_hand),0)::int AS stock_on_hand
       FROM medicines m LEFT JOIN medicine_batches b ON b.medicine_id=m.id
       WHERE m.is_active=TRUE GROUP BY m.id
       HAVING COALESCE(SUM(b.quantity_on_hand),0)<=m.reorder_level ORDER BY m.name`,
    ),
    pool.query(
      `SELECT m.name AS medicine_name,b.batch_number,b.quantity_on_hand,b.expires_on
       FROM medicine_batches b JOIN medicines m ON m.id=b.medicine_id
       WHERE b.quantity_on_hand>0 AND b.expires_on BETWEEN CURRENT_DATE AND CURRENT_DATE+INTERVAL '60 days'
       ORDER BY b.expires_on LIMIT 100`,
    ),
  ])
  sendData(response, {
    sales: camelize(sales.rows[0]),
    lowStock: lowStock.rows.map(camelize),
    expiringBatches: expiring.rows.map(camelize),
  })
}))

router.get('/lab/tests', requireRoles('admin', 'doctor', 'lab_technician'), asyncHandler(async (request, response) => {
  const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 100) : ''
  const result = await pool.query(
    `SELECT * FROM lab_tests WHERE is_active=TRUE
     AND ($1='' OR name ILIKE '%'||$1||'%' OR test_code ILIKE '%'||$1||'%' OR category ILIKE '%'||$1||'%')
     ORDER BY category,name LIMIT 200`,
    [search],
  )
  sendData(response, result.rows.map(camelize))
}))

router.post('/lab/tests', requireRoles('admin', 'lab_technician'), asyncHandler(async (request, response) => {
  const body = bodyObject(request.body)
  const price = Number(body.price ?? 0)
  if (!Number.isFinite(price) || price < 0) throw new HttpError(400, 'price cannot be negative.')
  const result = await pool.query(
    `INSERT INTO lab_tests (test_code,name,category,description,price)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [
      requiredText(body.testCode, 'testCode', 40),
      requiredText(body.name, 'name', 160),
      requiredText(body.category, 'category', 100),
      optionalText(body.description, 'description', 2000),
      price,
    ],
  )
  sendData(response, camelize(result.rows[0]), 201)
}))

router.get('/lab/orders', requireRoles('admin', 'doctor', 'nurse', 'lab_technician'), asyncHandler(async (request, response) => {
  const { limit, offset } = pagination(request)
  const status = typeof request.query.status === 'string' ? request.query.status.toLowerCase().replace(/[\s-]+/g, '_') : null
  let doctorId: number | null = null
  if (request.user?.role === 'doctor') {
    const doctor = await pool.query('SELECT id FROM doctors WHERE user_id=$1', [request.user.id])
    if (!doctor.rowCount) throw new HttpError(403, 'The signed-in account is not linked to a doctor profile.')
    doctorId = Number(doctor.rows[0].id)
  }
  const result = await pool.query(
    `SELECT lo.*,p.patient_number,p.first_name AS patient_first_name,p.last_name AS patient_last_name,
            du.first_name AS doctor_first_name,du.last_name AS doctor_last_name,
            COUNT(oi.id)::int AS test_count
     FROM lab_orders lo JOIN patients p ON p.id=lo.patient_id
     JOIN doctors d ON d.id=lo.ordering_doctor_id JOIN users du ON du.id=d.user_id
     LEFT JOIN lab_order_items oi ON oi.lab_order_id=lo.id
     WHERE ($1::lab_order_status IS NULL OR lo.status=$1::lab_order_status)
       AND ($2::bigint IS NULL OR lo.ordering_doctor_id=$2)
     GROUP BY lo.id,p.patient_number,p.first_name,p.last_name,du.first_name,du.last_name
     ORDER BY lo.requested_at DESC LIMIT $3 OFFSET $4`,
    [status, doctorId, limit, offset],
  )
  sendData(response, result.rows.map(camelize))
}))

router.get('/lab/orders/:id', requireRoles('admin', 'doctor', 'nurse', 'lab_technician'), asyncHandler(async (request, response) => {
  const id = numericId(request.params.id)
  const order = await pool.query(
    `SELECT lo.*,p.patient_number,p.first_name AS patient_first_name,p.last_name AS patient_last_name,
            du.first_name AS doctor_first_name,du.last_name AS doctor_last_name
     FROM lab_orders lo JOIN patients p ON p.id=lo.patient_id
     JOIN doctors d ON d.id=lo.ordering_doctor_id JOIN users du ON du.id=d.user_id
     WHERE lo.id=$1`,
    [id],
  )
  if (!order.rowCount) throw new HttpError(404, 'Laboratory order not found.')
  if (request.user?.role === 'doctor') {
    const doctor = await pool.query('SELECT id FROM doctors WHERE user_id=$1', [request.user.id])
    if (Number(doctor.rows[0]?.id) !== Number(order.rows[0].ordering_doctor_id)) throw new HttpError(403, 'You can only view your own laboratory orders.')
  }
  const items = await pool.query(
    `SELECT oi.*,t.test_code,t.name AS test_name,t.category,
            r.result_value,r.unit,r.reference_range,r.is_abnormal,r.interpretation,r.verified_at
     FROM lab_order_items oi JOIN lab_tests t ON t.id=oi.lab_test_id
     LEFT JOIN lab_results r ON r.lab_order_item_id=oi.id
     WHERE oi.lab_order_id=$1 ORDER BY t.category,t.name`,
    [id],
  )
  sendData(response, { ...camelize(order.rows[0]), items: items.rows.map(camelize) })
}))

router.post('/lab/orders', requireRoles('admin', 'doctor'), asyncHandler(async (request, response) => {
  const body = bodyObject(request.body)
  const patientId = numericId(body.patientId, 'patientId')
  let doctorId: number
  if (request.user?.role === 'doctor') {
    const doctor = await pool.query('SELECT id FROM doctors WHERE user_id=$1', [request.user.id])
    if (!doctor.rowCount) throw new HttpError(403, 'The signed-in account is not linked to a doctor profile.')
    doctorId = Number(doctor.rows[0].id)
  } else {
    doctorId = numericId(body.doctorId, 'doctorId')
  }
  if (!Array.isArray(body.testIds) || body.testIds.length === 0 || body.testIds.length > 50) {
    throw new HttpError(400, 'testIds must contain between 1 and 50 laboratory tests.')
  }
  const testIds = [...new Set(body.testIds.map((id, index) => numericId(id, `testIds[${index}]`)))]
  const priority = body.priority === undefined ? 'routine' : requiredText(body.priority, 'priority', 16).toLowerCase()
  if (!['routine', 'urgent'].includes(priority)) throw new HttpError(400, 'priority must be routine or urgent.')
  const appointmentId = body.appointmentId === undefined || body.appointmentId === null
    ? null
    : numericId(body.appointmentId, 'appointmentId')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const patient = await client.query('SELECT id FROM patients WHERE id=$1 AND is_active=TRUE', [patientId])
    const doctor = await client.query('SELECT id FROM doctors WHERE id=$1', [doctorId])
    const tests = await client.query(
      'SELECT id FROM lab_tests WHERE id=ANY($1::bigint[]) AND is_active=TRUE',
      [testIds],
    )
    if (!patient.rowCount) throw new HttpError(404, 'Patient not found.')
    if (!doctor.rowCount) throw new HttpError(404, 'Doctor not found.')
    if (tests.rowCount !== testIds.length) throw new HttpError(400, 'One or more selected tests are unavailable.')
    if (appointmentId) {
      const appointment = await client.query(
        'SELECT 1 FROM appointments WHERE id=$1 AND patient_id=$2 AND doctor_id=$3',
        [appointmentId, patientId, doctorId],
      )
      if (!appointment.rowCount) throw new HttpError(400, 'The appointment must belong to this patient and doctor.')
    }
    const order = await client.query(
      `INSERT INTO lab_orders
       (order_number,patient_id,ordering_doctor_id,appointment_id,priority,notes)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [
        `LAB-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 8).toUpperCase()}`,
        patientId, doctorId, appointmentId, priority, optionalText(body.notes, 'notes', 5000),
      ],
    )
    for (const testId of testIds) {
      await client.query(
        'INSERT INTO lab_order_items (lab_order_id,lab_test_id,instructions) VALUES ($1,$2,$3)',
        [order.rows[0].id, testId, optionalText(body.instructions, 'instructions', 2000)],
      )
    }
    await client.query('COMMIT')
    sendData(response, camelize(order.rows[0]), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

router.patch('/lab/orders/:id/status', requireRoles('admin', 'lab_technician'), asyncHandler(async (request, response) => {
  const id = numericId(request.params.id)
  const body = bodyObject(request.body)
  const status = requiredText(body.status, 'status', 24).toLowerCase().replace(/[\s-]+/g, '_')
  if (!['requested', 'collected', 'in_progress', 'completed', 'cancelled'].includes(status)) {
    throw new HttpError(400, 'Laboratory order status is not supported.')
  }
  const result = await pool.query(
    `UPDATE lab_orders SET status=$1,
       collected_at=CASE WHEN $1 IN ('collected','in_progress','completed') THEN COALESCE(collected_at,NOW()) ELSE collected_at END
     WHERE id=$2 AND status NOT IN ('completed','cancelled') RETURNING *`,
    [status, id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Open laboratory order not found.')
  sendData(response, camelize(result.rows[0]))
}))

router.post('/lab/order-items/:id/result', requireRoles('admin', 'lab_technician'), asyncHandler(async (request, response) => {
  const itemId = numericId(request.params.id)
  const body = bodyObject(request.body)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const item = await client.query(
      `SELECT oi.id,oi.lab_order_id,lo.status FROM lab_order_items oi
       JOIN lab_orders lo ON lo.id=oi.lab_order_id WHERE oi.id=$1 FOR UPDATE`,
      [itemId],
    )
    if (!item.rowCount || ['cancelled', 'completed'].includes(item.rows[0].status)) {
      throw new HttpError(404, 'Open laboratory test item not found.')
    }
    const result = await client.query(
      `INSERT INTO lab_results
       (lab_order_item_id,result_value,unit,reference_range,is_abnormal,interpretation,verified_by,verified_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,NOW())
       ON CONFLICT (lab_order_item_id) DO UPDATE SET result_value=EXCLUDED.result_value,
         unit=EXCLUDED.unit,reference_range=EXCLUDED.reference_range,is_abnormal=EXCLUDED.is_abnormal,
         interpretation=EXCLUDED.interpretation,verified_by=EXCLUDED.verified_by,verified_at=NOW()
       RETURNING *`,
      [
        itemId,
        requiredText(body.resultValue, 'resultValue', 5000),
        optionalText(body.unit, 'unit', 40),
        optionalText(body.referenceRange, 'referenceRange', 120),
        body.isAbnormal === true,
        optionalText(body.interpretation, 'interpretation', 5000),
        request.user!.id,
      ],
    )
    await client.query("UPDATE lab_order_items SET status='completed' WHERE id=$1", [itemId])
    const incomplete = await client.query(
      `SELECT COUNT(*) AS count FROM lab_order_items
       WHERE lab_order_id=$1 AND status<>'completed'`,
      [item.rows[0].lab_order_id],
    )
    if (Number(incomplete.rows[0].count) === 0) {
      await client.query("UPDATE lab_orders SET status='completed' WHERE id=$1", [item.rows[0].lab_order_id])
    } else {
      await client.query(
        "UPDATE lab_orders SET status='in_progress',collected_at=COALESCE(collected_at,NOW()) WHERE id=$1 AND status='requested'",
        [item.rows[0].lab_order_id],
      )
    }
    await client.query('COMMIT')
    sendData(response, camelize(result.rows[0]), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

export default router
