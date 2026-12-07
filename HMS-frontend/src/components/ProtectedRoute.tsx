import type { ReactNode } from 'react'
import type { User, UserRole } from '../models/user'

export function ProtectedRoute({
  user,
  allowedRoles,
  children,
  fallback,
}: {
  user: User | null
  allowedRoles?: UserRole[]
  children: ReactNode
  fallback?: ReactNode
}) {
  if (!user) return <>{fallback ?? <main className="grid min-h-screen place-items-center">Please sign in.</main>}</>
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <>{fallback ?? <main className="grid min-h-screen place-items-center text-red-600">Access denied.</main>}</>
  }
  return <>{children}</>
}