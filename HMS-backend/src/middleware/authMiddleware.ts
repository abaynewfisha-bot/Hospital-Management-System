import type { NextFunction, Request, Response } from 'express'
import jwt, { type JwtPayload } from 'jsonwebtoken'
import { HttpError } from '../utils/http'
import { pool } from '../config/database'

export type UserRole =
  | 'admin'
  | 'receptionist'
  | 'doctor'
  | 'nurse'
  | 'pharmacist'
  | 'lab_technician'
  | 'accountant'

export interface AuthenticatedUser {
  id: number
  email: string
  role: UserRole
  doctorId?: number
  nurseId?: number
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser
    }
  }
}

const roles: UserRole[] = [
  'admin',
  'receptionist',
  'doctor',
  'nurse',
  'pharmacist',
  'lab_technician',
  'accountant',
]

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new HttpError(500, 'JWT_SECRET must be configured with at least 32 characters.')
  }
  return secret
}

export function createAccessToken(user: AuthenticatedUser): string {
  return jwt.sign(
    { sub: String(user.id), email: user.email, role: user.role },
    getJwtSecret(),
    { expiresIn: '8h' },
  )
}

export function authenticate(request: Request, _response: Response, next: NextFunction): void {
  try {
    const header = request.header('authorization')
    if (!header?.startsWith('Bearer ')) throw new HttpError(401, 'Authentication is required.')

    const payload = jwt.verify(header.slice(7), getJwtSecret())
    if (typeof payload === 'string') throw new HttpError(401, 'Invalid access token.')
    const claims = payload as JwtPayload
    const id = Number(claims.sub)
    if (!Number.isSafeInteger(id) || id < 1 || typeof claims.email !== 'string' || !roles.includes(claims.role as UserRole)) {
      throw new HttpError(401, 'Invalid access token.')
    }

    void pool.query<{ id: string; email: string; role: UserRole }>(
      'SELECT id,email,role FROM users WHERE id=$1 AND is_active=TRUE',
      [id],
    ).then((result) => {
      if (!result.rowCount) throw new HttpError(401, 'Account is inactive or no longer exists.')
      request.user = {
        id: Number(result.rows[0].id),
        email: result.rows[0].email,
        role: result.rows[0].role,
      }
      next()
    }).catch(next)
  } catch (error) {
    next(error)
  }
}

export function optionalAuthenticate(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  if (!request.header('authorization')) return next()
  authenticate(request, _response, next)
}