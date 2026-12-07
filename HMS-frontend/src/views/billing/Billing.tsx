import { useEffect, useMemo, useState } from 'react'
import { DataTable } from '../../components/DataTable'
import type { Invoice } from '../../models/billing'
import { billingService } from '../../services/billingService'

export function Billing() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    billingService.invoices({ limit: 100 })
      .then(setInvoices)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unable to load billing records.'))
  }, [])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    if (!needle) return invoices
    return invoices.filter((invoice) =>
      `${invoice.invoiceNumber} ${invoice.patientFirstName ?? ''} ${invoice.patientLastName ?? ''} ${invoice.status}`.toLowerCase().includes(needle),
    )
  }, [invoices, search])

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <h2 className="m-0 text-base font-semibold text-slate-800">Billing</h2>
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search invoices..." className="h-9 rounded-lg border border-slate-200 px-3 text-sm outline-none" />
      </div>
      {error && <p className="mx-4 mt-3 text-sm text-red-600">{error}</p>}
      <DataTable
        rows={filtered}
        getRowKey={(row) => row.id}
        columns={[
          { key: 'number', header: 'Invoice', render: (row) => row.invoiceNumber },
          { key: 'patient', header: 'Patient', render: (row) => `${row.patientFirstName ?? ''} ${row.patientLastName ?? ''}`.trim() || `Patient #${row.patientId}` },
          { key: 'status', header: 'Status', render: (row) => <span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{row.status.replace('_', ' ')}</span> },
          { key: 'total', header: 'Total', align: 'right', render: (row) => `${row.currency} ${Number(row.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}` },
          { key: 'paid', header: 'Paid', align: 'right', render: (row) => `${row.currency} ${Number(row.paidAmount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}` },
        ]}
      />
    </section>
  )
}