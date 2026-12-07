import { useEffect, useMemo, useState } from 'react'
import { DataTable } from '../../components/DataTable'
import type { Patient } from '../../models/patient'
import { patientService } from '../../services/patientService'

export function PatientList() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    patientService.list({ limit: 100 })
      .then(setPatients)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unable to load patients.'))
  }, [])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    if (!needle) return patients
    return patients.filter((patient) =>
      `${patient.patientNumber} ${patient.firstName} ${patient.lastName} ${patient.phone}`.toLowerCase().includes(needle),
    )
  }, [patients, search])

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <h2 className="m-0 text-base font-semibold text-slate-800">Patients</h2>
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search patients..." className="h-9 rounded-lg border border-slate-200 px-3 text-sm outline-none" />
      </div>
      {error && <p className="mx-4 mt-3 text-sm text-red-600">{error}</p>}
      <DataTable
        rows={filtered}
        getRowKey={(row) => row.id}
        columns={[
          { key: 'number', header: 'Patient number', render: (row) => row.patientNumber },
          { key: 'name', header: 'Name', render: (row) => `${row.firstName} ${row.lastName}` },
          { key: 'phone', header: 'Phone', render: (row) => row.phone },
          { key: 'gender', header: 'Gender', render: (row) => row.gender.replace('_', ' ') },
          { key: 'status', header: 'Status', render: (row) => <span className={`rounded-full px-2 py-1 text-xs ${row.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{row.isActive ? 'Active' : 'Inactive'}</span> },
        ]}
      />
    </section>
  )
}