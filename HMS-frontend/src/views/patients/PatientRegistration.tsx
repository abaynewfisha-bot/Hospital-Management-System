import { useState, type FormEvent } from 'react'
import type { PatientInput } from '../../models/patient'
import { patientService } from '../../services/patientService'

export function PatientRegistration({ onCreated }: { onCreated?: () => void }) {
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    const form = new FormData(event.currentTarget)
    const input: PatientInput = {
      firstName: String(form.get('firstName') ?? '').trim(),
      lastName: String(form.get('lastName') ?? '').trim(),
      gender: String(form.get('gender') ?? 'prefer_not_to_say') as PatientInput['gender'],
      phone: String(form.get('phone') ?? '').trim(),
      dateOfBirth: String(form.get('dateOfBirth') ?? '').trim() || null,
      email: String(form.get('email') ?? '').trim() || null,
      address: String(form.get('address') ?? '').trim() || null,
    }

    try {
      await patientService.create(input)
      setMessage('Patient registered successfully.')
      event.currentTarget.reset()
      onCreated?.()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to register patient.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="mt-0 text-base font-semibold text-slate-800">Register patient</h2>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm text-slate-600">First name *
          <input name="firstName" required className="h-10 rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400" />
        </label>
        <label className="grid gap-1 text-sm text-slate-600">Last name *
          <input name="lastName" required className="h-10 rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400" />
        </label>
        <label className="grid gap-1 text-sm text-slate-600">Gender *
          <select name="gender" required defaultValue="prefer_not_to_say" className="h-10 rounded-lg border border-slate-200 px-3 outline-none">
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="non_binary">Non-binary</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm text-slate-600">Phone *
          <input name="phone" required className="h-10 rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400" />
        </label>
        <label className="grid gap-1 text-sm text-slate-600">Date of birth
          <input name="dateOfBirth" type="date" className="h-10 rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400" />
        </label>
        <label className="grid gap-1 text-sm text-slate-600">Email
          <input name="email" type="email" className="h-10 rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400" />
        </label>
        <label className="grid gap-1 text-sm text-slate-600 sm:col-span-2">Address
          <textarea name="address" rows={3} className="rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-blue-400" />
        </label>
        <div className="sm:col-span-2">
          {message && <p className="text-sm text-emerald-600">{message}</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button disabled={saving} type="submit" className="h-10 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? 'Saving...' : 'Register patient'}
          </button>
        </div>
      </form>
    </section>
  )
}