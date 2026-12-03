import { pool } from '../config/database'

export interface UserRow {
  id: string
  email: string
  password_hash: string
  role: 'admin' | 'receptionist' | 'doctor' | 'nurse' | 'pharmacist' | 'lab_technician' | 'accountant'
  first_name: string
  last_name: string
  phone: string | null
  is_active: boolean
}

export async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  const result = await pool.query<UserRow>(
    `SELECT id, email, password_hash, role, first_name, last_name, phone, is_active
     FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
    [email],
  )
  return result.rows[0]
}

export async function findUserById(id: number) {
  const result = await pool.query(
    `SELECT u.id, u.email, u.role, u.first_name, u.last_name, u.phone, u.is_active,
            d.id AS doctor_id, n.id AS nurse_id
     FROM users u
     LEFT JOIN doctors d ON d.user_id = u.id
     LEFT JOIN nurses n ON n.user_id = u.id
     WHERE u.id = $1 AND u.is_active = TRUE`,
    [id],
  )
  return result.rows[0]
}