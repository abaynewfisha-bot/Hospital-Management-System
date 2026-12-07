import { useState, type FormEvent } from 'react'
import type { User } from '../../models/user'
import { login } from '../../services/authService'
import { isLocalDemoMode } from '../../services/api'

export default function Login({
  onLogin,
  initialError = '',
}: {
  onLogin: (user: User) => void
  initialError?: string
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(initialError)
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (isLocalDemoMode) {
        const demoAccounts = {
          'admin@local.hms': { role: 'admin' as const, firstName: 'Demo', lastName: 'Administrator' },
          'receptionist@local.hms': { role: 'receptionist' as const, firstName: 'Demo', lastName: 'Receptionist' },
          'doctor@local.hms': { role: 'doctor' as const, firstName: 'Demo', lastName: 'Doctor' },
          'nurse@local.hms': { role: 'nurse' as const, firstName: 'Demo', lastName: 'Nurse' },
          'pharmacist@local.hms': { role: 'pharmacist' as const, firstName: 'Demo', lastName: 'Pharmacist' },
          'lab@local.hms': { role: 'lab_technician' as const, firstName: 'Demo', lastName: 'Technician' },
          'accountant@local.hms': { role: 'accountant' as const, firstName: 'Demo', lastName: 'Accountant' },
        } as const
        const normalizedEmail = email.trim().toLowerCase()
        const account = demoAccounts[normalizedEmail as keyof typeof demoAccounts]
        if (!account || password !== 'HMS@123') {
          throw new Error('Use one of the local demo account credentials.')
        }
        onLogin({ id: 0, email: normalizedEmail, role: account.role, firstName: account.firstName, lastName: account.lastName, phone: null })
      } else {
        onLogin(await login({ email, password }))
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-600">AstroCare</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Sign in to your workspace</h1>
          <p className="mt-2 text-sm text-slate-500">Use your hospital account to continue.</p>
        </div>
        <form className="space-y-5" onSubmit={submit}>
          <label className="block text-sm font-medium text-slate-700">
            Email address
            <input
              autoComplete="username"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              autoComplete="current-password"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          <button
            className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
            disabled={submitting}
            type="submit"
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
          {isLocalDemoMode && (
            <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <strong>Demo password:</strong> HMS@123
              <div className="mt-1 leading-relaxed">
                admin@local.hms · receptionist@local.hms · doctor@local.hms<br />
                nurse@local.hms · pharmacist@local.hms · lab@local.hms · accountant@local.hms
              </div>
            </div>
          )}
        </form>
      </section>
    </main>
  )
}
