import type { RequestHandler } from 'express'
import type { UserRole } from './authMiddleware'
import { HttpError } from '../utils/http'

export function requireRoles(...allowedRoles: UserRole[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.user) return next(new HttpError(401, 'Authentication is required.'))
    if (!allowedRoles.includes(request.user.role)) {
      return next(new HttpError(403, 'You do not have permission to perform this action.'))
    }
    next()
  }
}