import type { ErrorRequestHandler } from 'express'
import { HttpError } from '../utils/http'

interface DatabaseError extends Error {
  code?: string
}

export const errorMiddleware: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  if (error instanceof HttpError) {
    response.status(error.statusCode).json({ error: error.message })
    return
  }

  const databaseError = error as DatabaseError
  if (databaseError.code === '23505') {
    response.status(409).json({ error: 'A record with the same unique value already exists.' })
    return
  }
  if (databaseError.code === '23503' || databaseError.code === '23514' || databaseError.code === '22P02') {
    response.status(400).json({ error: 'The submitted data is invalid or references a missing record.' })
    return
  }
  if (databaseError.code === 'ECONNREFUSED' || databaseError.code === '08001' || databaseError.code === '08006') {
    response.status(503).json({ error: 'The database is unavailable. Check the PostgreSQL connection settings.' })
    return
  }

  console.error('Unhandled API error:', error)
  response.status(500).json({ error: 'An unexpected server error occurred.' })
}