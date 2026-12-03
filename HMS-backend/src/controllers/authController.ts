import bcrypt from 'bcryptjs'
import type { Request, Response } from 'express'
import { pool } from '../config/database'
import { createAccessToken } from '../middleware/authMiddleware'
import { findUserByEmail, findUserById } from '../models/userModel'
import { asyncHandler, bodyObject, camelize, requiredText, sendData } from '../utils/http'

export const login = asyncHandler(async (request: Request, response: Response) => {
  const body = bodyObject(request.body)
  const email = requiredText(body.email, 'email', 254).toLowerCase()
  const password = requiredText(body.password, 'password', 200)
  const user = await findUserByEmail(email)

  if (!user || !user.is_active || !(await bcrypt.compare(password, user.password_hash))) {
    response.status(401).json({ error: 'Email or password is incorrect.' })
    return
  }

  await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id])
  const profile = {
    id: Number(user.id),
    email: user.email,
    role: user.role,
    firstName: user.first_name,
    lastName: user.last_name,
    phone: user.phone,
  }
  sendData(response, { user: profile, accessToken: createAccessToken(profile) })
})

export const me = asyncHandler(async (request: Request, response: Response) => {
  const user = await findUserById(request.user!.id)
  if (!user) {
    response.status(401).json({ error: 'Account is inactive or no longer exists.' })
    return
  }
  sendData(response, camelize(user))
})