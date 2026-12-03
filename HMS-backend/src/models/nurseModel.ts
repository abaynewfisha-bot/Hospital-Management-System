import { pool } from '../config/database'

export async function listNurses(options: { search: string; availability: string | null; limit: number; offset: number }) {
  return pool.query(
    `SELECT n.id, n.nurse_code, n.department_id, n.gender, n.qualifications,
            n.experience_years, n.shift_period, n.availability, n.created_at,
            u.first_name, u.last_name, u.email, u.phone, dep.name AS department_name
     FROM nurses n JOIN users u ON u.id = n.user_id
     JOIN departments dep ON dep.id = n.department_id
     WHERE u.is_active = TRUE
       AND ($1 = '' OR n.nurse_code ILIKE '%' || $1 || '%'
         OR u.first_name ILIKE '%' || $1 || '%' OR u.last_name ILIKE '%' || $1 || '%'
         OR dep.name ILIKE '%' || $1 || '%')
       AND ($2::nurse_availability IS NULL OR n.availability = $2::nurse_availability)
     ORDER BY u.last_name, u.first_name LIMIT $3 OFFSET $4`,
    [options.search, options.availability, options.limit, options.offset],
  )
}