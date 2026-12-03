import { pool } from '../config/database'

export async function listPrescriptions(options: {
  search: string
  status: string | null
  doctorId: number | null
  patientId: number | null
  limit: number
  offset: number
}) {
  return pool.query(
    `SELECT rx.id,rx.prescription_number,rx.patient_id,rx.doctor_id,rx.appointment_id,
            rx.status,rx.prescribed_at,rx.notes,
            p.patient_number,p.first_name AS patient_first_name,p.last_name AS patient_last_name,
            u.first_name AS doctor_first_name,u.last_name AS doctor_last_name,
            COUNT(pi.id)::int AS medicine_count
     FROM prescriptions rx JOIN patients p ON p.id=rx.patient_id
     JOIN doctors d ON d.id=rx.doctor_id JOIN users u ON u.id=d.user_id
     LEFT JOIN prescription_items pi ON pi.prescription_id=rx.id
     WHERE ($1='' OR rx.prescription_number ILIKE '%'||$1||'%'
       OR p.first_name ILIKE '%'||$1||'%' OR p.last_name ILIKE '%'||$1||'%')
       AND ($2::prescription_status IS NULL OR rx.status=$2::prescription_status)
       AND ($3::bigint IS NULL OR rx.doctor_id=$3)
       AND ($4::bigint IS NULL OR rx.patient_id=$4)
     GROUP BY rx.id,p.patient_number,p.first_name,p.last_name,u.first_name,u.last_name
     ORDER BY rx.prescribed_at DESC LIMIT $5 OFFSET $6`,
    [options.search, options.status, options.doctorId, options.patientId, options.limit, options.offset],
  )
}