import { randomUUID } from 'node:crypto'
import type { Request, Response } from 'express'
import { pool } from '../config/database'
import { listPrescriptions } from '../models/prescriptionModel'
import { asyncHandler, bodyObject, camelize, numericId, optionalText, pagination, requiredText, sendData } from '../utils/http'
import { HttpError } from '../utils/http'

function prescriptionNumber() {
  return `RX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 8).toUpperCase()}`
}

async function doctorIdForUser(userId: number): Promise<number> {
  const result = await pool.query<{ id: string }>('SELECT id FROM doctors WHERE user_id=$1', [userId])
  if (!result.rowCount) throw new HttpError(403, 'The signed-in account is not linked to a doctor profile.')
  return Number(result.rows[0].id)
}

export const listPrescriptionsHandler = asyncHandler(async (request: Request, response: Response) => {
  const { limit, offset } = pagination(request)
  let doctorId: number | null = null
  if (request.user?.role === 'doctor') doctorId = await doctorIdForUser(request.user.id)
  const patientId = typeof request.query.patientId === 'string' ? numericId(request.query.patientId, 'patientId') : null
  const status = typeof request.query.status === 'string'
    ? request.query.status.toLowerCase().replace(/[\s-]+/g, '_')
    : null
  const result = await listPrescriptions({
    search: typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 120) : '',
    status,
    doctorId,
    patientId,
    limit,
    offset,
  })
  sendData(response, result.rows.map(camelize))
})

export const getPrescription = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const result = await pool.query(
    `SELECT rx.*,p.patient_number,p.first_name AS patient_first_name,p.last_name AS patient_last_name,
            u.first_name AS doctor_first_name,u.last_name AS doctor_last_name
     FROM prescriptions rx JOIN patients p ON p.id=rx.patient_id
     JOIN doctors d ON d.id=rx.doctor_id JOIN users u ON u.id=d.user_id WHERE rx.id=$1`,
    [id],
  )
  if (!result.rowCount) throw new HttpError(404, 'Prescription not found.')
  if (request.user?.role === 'doctor' && Number(result.rows[0].doctor_id) !== await doctorIdForUser(request.user.id)) {
    throw new HttpError(403, 'You can only view your own prescriptions.')
  }
  const items = await pool.query(
    `SELECT pi.*,m.name AS medicine_name,m.generic_name,m.strength,m.dosage_form,m.unit
     FROM prescription_items pi JOIN medicines m ON m.id=pi.medicine_id
     WHERE pi.prescription_id=$1 ORDER BY pi.id`,
    [id],
  )
  sendData(response, { ...camelize(result.rows[0]), items: items.rows.map(camelize) })
})

export const createPrescription = asyncHandler(async (request: Request, response: Response) => {
  const body = bodyObject(request.body)
  const patientId = numericId(body.patientId, 'patientId')
  const doctorId = request.user?.role === 'doctor'
    ? await doctorIdForUser(request.user.id)
    : numericId(body.doctorId, 'doctorId')
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
    throw new HttpError(400, 'items must contain between 1 and 50 medicines.')
  }
  const items = body.items.map((item, index) => {
    const value = bodyObject(item)
    const quantity = Number(value.quantity)
    const durationDays = value.durationDays === undefined || value.durationDays === null || value.durationDays === ''
      ? null
      : Number(value.durationDays)
    if (!Number.isInteger(quantity) || quantity < 1) throw new HttpError(400, `items[${index}].quantity must be a positive integer.`)
    if (durationDays !== null && (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365)) {
      throw new HttpError(400, `items[${index}].durationDays must be between 1 and 365.`)
    }
    return {
      medicineId: numericId(value.medicineId, `items[${index}].medicineId`),
      dosage: requiredText(value.dosage, `items[${index}].dosage`, 120),
      route: optionalText(value.route, `items[${index}].route`, 80),
      frequency: requiredText(value.frequency, `items[${index}].frequency`, 120),
      durationDays,
      quantity,
      instructions: optionalText(value.instructions, `items[${index}].instructions`, 2000),
    }
  })
  const appointmentId = body.appointmentId === undefined || body.appointmentId === null
    ? null
    : numericId(body.appointmentId, 'appointmentId')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const patient = await client.query('SELECT id FROM patients WHERE id=$1 AND is_active=TRUE', [patientId])
    const doctor = await client.query('SELECT id FROM doctors WHERE id=$1 AND availability <> $2', [doctorId, 'on_leave'])
    if (!patient.rowCount) throw new HttpError(404, 'Patient not found.')
    if (!doctor.rowCount) throw new HttpError(404, 'Doctor not found.')
    if (appointmentId) {
      const appointment = await client.query(
        'SELECT 1 FROM appointments WHERE id=$1 AND patient_id=$2 AND doctor_id=$3',
        [appointmentId, patientId, doctorId],
      )
      if (!appointment.rowCount) throw new HttpError(400, 'The appointment must belong to this patient and doctor.')
    }
    const header = await client.query(
      `INSERT INTO prescriptions (prescription_number,patient_id,doctor_id,appointment_id,notes)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [prescriptionNumber(), patientId, doctorId, appointmentId, optionalText(body.notes, 'notes', 5000)],
    )
    for (const item of items) {
      await client.query(
        `INSERT INTO prescription_items
         (prescription_id,medicine_id,dosage,route,frequency,duration_days,quantity,instructions)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          header.rows[0].id, item.medicineId, item.dosage, item.route, item.frequency,
          item.durationDays, item.quantity, item.instructions,
        ],
      )
    }
    await client.query('COMMIT')
    sendData(response, camelize(header.rows[0]), 201)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
})

export const dispensePrescription = asyncHandler(async (request: Request, response: Response) => {
  const id = numericId(request.params.id)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const prescription = await client.query(
      `SELECT * FROM prescriptions WHERE id=$1 AND status IN ('pending','ready') FOR UPDATE`,
      [id],
    )
    if (!prescription.rowCount) throw new HttpError(409, 'Prescription is not available for dispensing.')
    const items = await client.query(
      'SELECT medicine_id,quantity FROM prescription_items WHERE prescription_id=$1 ORDER BY medicine_id',
      [id],
    )
    if (!items.rowCount) throw new HttpError(409, 'Prescription has no medicines.')

    for (const item of items.rows) {
      let remaining = Number(item.quantity)
      const batches = await client.query(
        `SELECT id,quantity_on_hand FROM medicine_batches
         WHERE medicine_id=$1 AND quantity_on_hand>0
           AND (expires_on IS NULL OR expires_on>=CURRENT_DATE)
         ORDER BY expires_on NULLS LAST,received_at FOR UPDATE`,
        [item.medicine_id],
      )
      const available = batches.rows.reduce((sum, batch) => sum + Number(batch.quantity_on_hand), 0)
      if (available < remaining) throw new HttpError(409, `Insufficient stock for medicine ID ${item.medicine_id}.`)

      for (const batch of batches.rows) {
        if (remaining === 0) break
        const quantity = Math.min(remaining, Number(batch.quantity_on_hand))
        await client.query(
          'UPDATE medicine_batches SET quantity_on_hand=quantity_on_hand-$1 WHERE id=$2',
          [quantity, batch.id],
        )
        await client.query(
          `INSERT INTO inventory_transactions
           (medicine_id,batch_id,transaction_type,quantity_change,reference_number,performed_by)
           VALUES ($1,$2,'dispense',$3,$4,$5)`,
          [item.medicine_id, batch.id, -quantity, prescription.rows[0].prescription_number, request.user!.id],
        )
        remaining -= quantity
      }
    }

    const result = await client.query(
      `UPDATE prescriptions SET status='dispensed',updated_at=NOW() WHERE id=$1 RETURNING *`,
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