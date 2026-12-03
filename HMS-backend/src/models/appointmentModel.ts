import { pool } from '../config/database'

export async function listAppointments(options: {
  search: string
  status: string | null
  from: string | null
  to: string | null
  doctorId: number | null
  limit: number
  offset: number
}) {
  return pool.query(
    `SELECT a.id, a.appointment_number, a.patient_id, a.doctor_id, a.department_id,
            a.scheduled_at, a.duration_minutes, a.visit_type, a.reason, a.status, a.notes,
            a.cancelled_at, a.cancellation_reason, a.created_at,
            p.patient_number, p.first_name AS patient_first_name, p.last_name AS patient_last_name,
            du.first_name AS doctor_first_name, du.last_name AS doctor_last_name,
            d.specialization, dep.name AS department_name
     FROM appointments a
     JOIN patients p ON p.id = a.patient_id
     JOIN doctors d ON d.id = a.doctor_id
     JOIN users du ON du.id = d.user_id
     JOIN departments dep ON dep.id = a.department_id
     WHERE ($1 = '' OR p.patient_number ILIKE '%' || $1 || '%'
       OR p.first_name ILIKE '%' || $1 || '%' OR p.last_name ILIKE '%' || $1 || '%'
       OR a.appointment_number ILIKE '%' || $1 || '%')
       AND ($2::appointment_status IS NULL OR a.status = $2::appointment_status)
       AND ($3::timestamptz IS NULL OR a.scheduled_at >= $3::timestamptz)
       AND ($4::timestamptz IS NULL OR a.scheduled_at < $4::timestamptz)
       AND ($5::bigint IS NULL OR a.doctor_id = $5)
     ORDER BY a.scheduled_at DESC
     LIMIT $6 OFFSET $7`,
    [options.search, options.status, options.from, options.to, options.doctorId, options.limit, options.offset],
  )
}