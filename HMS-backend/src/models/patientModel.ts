import { pool } from '../config/database'

export async function searchPatients(
  search: string,
  limit: number,
  offset: number,
  role: string | undefined,
  userId: number | undefined,
) {
  const result = await pool.query(
    `SELECT id, patient_number, title, first_name, middle_name, last_name, date_of_birth,
            gender, phone, alternate_phone, email, city, blood_type, registered_at, is_active
     FROM patients
     WHERE is_active = TRUE
       AND ($1 = '' OR patient_number ILIKE '%' || $1 || '%'
         OR first_name ILIKE '%' || $1 || '%' OR middle_name ILIKE '%' || $1 || '%'
         OR last_name ILIKE '%' || $1 || '%' OR phone ILIKE '%' || $1 || '%'
         OR email ILIKE '%' || $1 || '%')
       AND ($4 <> 'doctor' OR EXISTS (
         SELECT 1 FROM doctors d
         WHERE d.user_id=$5 AND (
           EXISTS (SELECT 1 FROM appointments a WHERE a.doctor_id=d.id AND a.patient_id=patients.id)
           OR EXISTS (SELECT 1 FROM medical_records mr WHERE mr.doctor_id=d.id AND mr.patient_id=patients.id)
         )
       ))
       AND ($4 <> 'nurse' OR EXISTS (
         SELECT 1 FROM nurse_assignments na JOIN nurses n ON n.id=na.nurse_id
         WHERE n.user_id=$5 AND na.patient_id=patients.id AND na.ends_at IS NULL
       ))
     ORDER BY registered_at DESC
     LIMIT $2 OFFSET $3`,
    [search, limit, offset, role ?? '', userId ?? null],
  )
  const count = await pool.query<{ count: string }>(
    `SELECT COUNT(*) AS count FROM patients
     WHERE is_active = TRUE
       AND ($1 = '' OR patient_number ILIKE '%' || $1 || '%'
         OR first_name ILIKE '%' || $1 || '%' OR middle_name ILIKE '%' || $1 || '%'
         OR last_name ILIKE '%' || $1 || '%' OR phone ILIKE '%' || $1 || '%'
         OR email ILIKE '%' || $1 || '%')
       AND ($2 <> 'doctor' OR EXISTS (
         SELECT 1 FROM doctors d
         WHERE d.user_id=$3 AND (
           EXISTS (SELECT 1 FROM appointments a WHERE a.doctor_id=d.id AND a.patient_id=patients.id)
           OR EXISTS (SELECT 1 FROM medical_records mr WHERE mr.doctor_id=d.id AND mr.patient_id=patients.id)
         )
       ))
       AND ($2 <> 'nurse' OR EXISTS (
         SELECT 1 FROM nurse_assignments na JOIN nurses n ON n.id=na.nurse_id
         WHERE n.user_id=$3 AND na.patient_id=patients.id AND na.ends_at IS NULL
       ))`,
    [search, role ?? '', userId ?? null],
  )
  return { rows: result.rows, total: Number(count.rows[0].count) }
}