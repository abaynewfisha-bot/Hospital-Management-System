import { pool } from '../config/database'

export async function listDoctors(options: { search: string; availability: string | null; limit: number; offset: number }) {
  return pool.query(
    `SELECT d.id, d.doctor_code, d.department_id, d.specialization, d.gender, d.qualification,
            d.license_number, d.experience_years, d.availability, d.created_at,
            u.first_name, u.last_name, u.email, u.phone, dep.name AS department_name
     FROM doctors d JOIN users u ON u.id = d.user_id
     JOIN departments dep ON dep.id = d.department_id
     WHERE u.is_active = TRUE
       AND ($1 = '' OR d.doctor_code ILIKE '%' || $1 || '%'
         OR u.first_name ILIKE '%' || $1 || '%' OR u.last_name ILIKE '%' || $1 || '%'
         OR d.specialization ILIKE '%' || $1 || '%' OR dep.name ILIKE '%' || $1 || '%')
       AND ($2::doctor_availability IS NULL OR d.availability = $2::doctor_availability)
     ORDER BY u.last_name, u.first_name LIMIT $3 OFFSET $4`,
    [options.search, options.availability, options.limit, options.offset],
  )
}