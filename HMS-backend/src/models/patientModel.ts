import { pool } from '../config/database'

export async function searchPatients(search: string, limit: number, offset: number) {
  const result = await pool.query(
    `SELECT id, patient_number, title, first_name, middle_name, last_name, date_of_birth,
            gender, phone, alternate_phone, email, city, blood_type, registered_at, is_active
     FROM patients
     WHERE is_active = TRUE
       AND ($1 = '' OR patient_number ILIKE '%' || $1 || '%'
         OR first_name ILIKE '%' || $1 || '%' OR middle_name ILIKE '%' || $1 || '%'
         OR last_name ILIKE '%' || $1 || '%' OR phone ILIKE '%' || $1 || '%'
         OR email ILIKE '%' || $1 || '%')
     ORDER BY registered_at DESC
     LIMIT $2 OFFSET $3`,
    [search, limit, offset],
  )
  const count = await pool.query<{ count: string }>(
    `SELECT COUNT(*) AS count FROM patients
     WHERE is_active = TRUE
       AND ($1 = '' OR patient_number ILIKE '%' || $1 || '%'
         OR first_name ILIKE '%' || $1 || '%' OR middle_name ILIKE '%' || $1 || '%'
         OR last_name ILIKE '%' || $1 || '%' OR phone ILIKE '%' || $1 || '%'
         OR email ILIKE '%' || $1 || '%')`,
    [search],
  )
  return { rows: result.rows, total: Number(count.rows[0].count) }
}