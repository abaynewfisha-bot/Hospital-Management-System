import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { pool } from '../config/database'
import { requiredText } from './http'

async function seedInitialAdmin(): Promise<void> {
  const email = requiredText(process.env.INITIAL_ADMIN_EMAIL, 'INITIAL_ADMIN_EMAIL', 254).toLowerCase()
  const password = requiredText(process.env.INITIAL_ADMIN_PASSWORD, 'INITIAL_ADMIN_PASSWORD', 200)
  const firstName = requiredText(process.env.INITIAL_ADMIN_FIRST_NAME, 'INITIAL_ADMIN_FIRST_NAME', 100)
  const lastName = requiredText(process.env.INITIAL_ADMIN_LAST_NAME, 'INITIAL_ADMIN_LAST_NAME', 100)
  if (password.length < 12) throw new Error('INITIAL_ADMIN_PASSWORD must contain at least 12 characters.')

  const existing = await pool.query('SELECT id FROM users WHERE LOWER(email)=LOWER($1)', [email])
  if (existing.rowCount) {
    console.info('An account already exists for INITIAL_ADMIN_EMAIL; no account was changed.')
    return
  }
  const passwordHash = await bcrypt.hash(password, 12)
  await pool.query(
    `INSERT INTO users (email,password_hash,role,first_name,last_name)
     VALUES ($1,$2,'admin',$3,$4)`,
    [email, passwordHash, firstName, lastName],
  )
  console.info(`Created initial administrator account for ${email}.`)
}

seedInitialAdmin()
  .catch((error: unknown) => {
    console.error('Failed to seed initial administrator:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await pool.end()
  })
