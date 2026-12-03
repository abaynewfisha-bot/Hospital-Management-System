import { pool } from '../config/database'

export async function listMedicalRecords(patientId: number | null, doctorId: number | null, limit: number, offset: number) {
  return pool.query(
    `SELECT mr.*, p.patient_number, p.first_name AS patient_first_name, p.last_name AS patient_last_name,
            u.first_name AS doctor_first_name, u.last_name AS doctor_last_name
     FROM medical_records mr JOIN patients p ON p.id=mr.patient_id
     JOIN doctors d ON d.id=mr.doctor_id JOIN users u ON u.id=d.user_id
     WHERE ($1::bigint IS NULL OR mr.patient_id=$1)
       AND ($2::bigint IS NULL OR mr.doctor_id=$2)
     ORDER BY mr.recorded_at DESC LIMIT $3 OFFSET $4`,
    [patientId, doctorId, limit, offset],
  )
}