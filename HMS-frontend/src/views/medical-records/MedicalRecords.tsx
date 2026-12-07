import { useEffect, useMemo, useState } from 'react'
import { DataTable } from '../../components/DataTable'
import type { MedicalRecord } from '../../models/clinical'
import { medicalRecordService } from '../../services/medicalRecordService'

export function MedicalRecords() {
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    medicalRecordService.list({ limit: 100 })
      .then(setRecords)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unable to load medical records.'))
  }, [])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    if (!needle) return records
    return records.filter((record) =>
      `${record.diagnosis} ${record.patientFirstName ?? ''} ${record.patientLastName ?? ''}`.toLowerCase().includes(needle),
    )
  }, [records, search])

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <h2 className="m-0 text-base font-semibold text-slate-800">Medical records</h2>
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records..." className="h-9 rounded-lg border border-slate-200 px-3 text-sm outline-none" />
      </div>
      {error && <p className="mx-4 mt-3 text-sm text-red-600">{error}</p>}
      <DataTable
        rows={filtered}
        getRowKey={(row) => row.id}
        columns={[
          { key: 'patient', header: 'Patient', render: (row) => `${row.patientFirstName ?? ''} ${row.patientLastName ?? ''}`.trim() || `Patient #${row.patientId}` },
          { key: 'doctor', header: 'Doctor', render: (row) => `${row.doctorFirstName ?? ''} ${row.doctorLastName ?? ''}`.trim() || `Doctor #${row.doctorId}` },
          { key: 'diagnosis', header: 'Diagnosis', render: (row) => row.diagnosis },
          { key: 'recorded', header: 'Recorded', render: (row) => new Date(row.recordedAt).toLocaleString() },
        ]}
      />
    </section>
  )
}