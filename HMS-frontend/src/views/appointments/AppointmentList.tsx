import { useEffect, useMemo, useState } from 'react'
import type { Appointment } from '../../models/appointment'
import { appointmentService } from '../../services/appointmentService'
import { DataTable } from '../../components/DataTable'

export function AppointmentList() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    appointmentService.list({ limit: 100 })
      .then(setAppointments)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unable to load appointments.'))
  }, [])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    if (!needle) return appointments
    return appointments.filter((row) =>
      `${row.appointmentNumber} ${row.patientFirstName ?? ''} ${row.patientLastName ?? ''} ${row.status}`.toLowerCase().includes(needle),
    )
  }, [appointments, search])

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <h2 className="m-0 text-base font-semibold text-slate-800">Appointments</h2>
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search appointments..." className="h-9 rounded-lg border border-slate-200 px-3 text-sm outline-none" />
      </div>
      {error && <p className="mx-4 mt-3 text-sm text-red-600">{error}</p>}
      <DataTable
        rows={filtered}
        getRowKey={(row) => row.id}
        columns={[
          { key: 'number', header: 'Appointment', render: (row) => row.appointmentNumber },
          { key: 'patient', header: 'Patient', render: (row) => `${row.patientFirstName ?? ''} ${row.patientLastName ?? ''}`.trim() || `Patient #${row.patientId}` },
          { key: 'doctor', header: 'Doctor', render: (row) => `${row.doctorFirstName ?? ''} ${row.doctorLastName ?? ''}`.trim() || `Doctor #${row.doctorId}` },
          { key: 'date', header: 'Scheduled', render: (row) => new Date(row.scheduledAt).toLocaleString() },
          { key: 'status', header: 'Status', render: (row) => <span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{row.status.replace('_', ' ')}</span> },
        ]}
      />
    </section>
  )
}