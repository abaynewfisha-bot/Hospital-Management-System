import type { NextFunction, Request, Response } from 'express'
import jwt, { type JwtPayload } from 'jsonwebtoken'
import { HttpError } from '../utils/http'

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
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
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

    request.user = { id, email: claims.email, role: claims.role as UserRole }
    next()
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