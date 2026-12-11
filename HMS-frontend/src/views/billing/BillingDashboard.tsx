import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  FileText,
  Filter,
  Heart,
  LogOut,
  MoreHorizontal,
  Receipt,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import { billingService } from '../../services/billingService'
import type { Payment as ApiPayment } from '../../models/billing'
import { isLocalDemoMode } from '../../services/api'

type Payment = {
  id: string
  claimId: string
  payer: string
  date: string
  type: 'EFT' | 'Check' | 'Credit Card' | 'Cash' | 'Insurance' | 'Other'
  claims: number
  gross: number
  adjustments: number
  status: 'Posted' | 'Pending'
  remittance: string
}

const initialPayments: Payment[] = [
  { id: 'PAY-0526-001', claimId: 'CLM-84526', payer: 'Medicaid', date: '2026-05-26', type: 'EFT', claims: 8, gross: 4125.5, adjustments: -245.3, status: 'Posted', remittance: 'ERA-20260526-01' },
  { id: 'PAY-0525-001', claimId: 'CLM-84525', payer: 'Medicaid', date: '2026-05-25', type: 'EFT', claims: 6, gross: 2895.6, adjustments: -120, status: 'Posted', remittance: 'ERA-20260525-02' },
  { id: 'PAY-0524-001', claimId: 'CLM-84524', payer: 'State Plan', date: '2026-05-24', type: 'Check', claims: 4, gross: 1250.75, adjustments: -95.75, status: 'Posted', remittance: 'CHK-840152' },
  { id: 'PAY-0523-001', claimId: 'CLM-84523', payer: 'Private Insurance', date: '2026-05-23', type: 'EFT', claims: 5, gross: 1987.2, adjustments: -180.35, status: 'Posted', remittance: 'ERA-20260523-01' },
  { id: 'PAY-0522-001', claimId: 'CLM-84522', payer: 'Other', date: '2026-05-22', type: 'Credit Card', claims: 2, gross: 455, adjustments: -45, status: 'Posted', remittance: 'CC-66201' },
  { id: 'PAY-0521-001', claimId: 'CLM-84521', payer: 'Medicaid', date: '2026-05-21', type: 'EFT', claims: 7, gross: 2604.1, adjustments: -145.25, status: 'Posted', remittance: 'ERA-20260521-03' },
  { id: 'PAY-0520-001', claimId: 'CLM-84520', payer: 'State Plan', date: '2026-05-20', type: 'Check', claims: 3, gross: 875.4, adjustments: -65.4, status: 'Pending', remittance: 'CHK-840097' },
  { id: 'PAY-0519-001', claimId: 'CLM-84519', payer: 'Medicaid', date: '2026-05-19', type: 'EFT', claims: 6, gross: 2806.3, adjustments: -170.15, status: 'Posted', remittance: 'ERA-20260519-02' },
  { id: 'PAY-0518-001', claimId: 'CLM-84518', payer: 'Private Insurance', date: '2026-05-18', type: 'EFT', claims: 4, gross: 1675.8, adjustments: -88.6, status: 'Posted', remittance: 'ERA-20260518-01' },
  { id: 'PAY-0517-001', claimId: 'CLM-84517', payer: 'Other', date: '2026-05-17', type: 'Credit Card', claims: 2, gross: 545, adjustments: -35, status: 'Pending', remittance: 'CC-66154' },
  { id: 'PAY-0516-001', claimId: 'CLM-84516', payer: 'Medicaid', date: '2026-05-16', type: 'EFT', claims: 5, gross: 2124.75, adjustments: -106.25, status: 'Posted', remittance: 'ERA-20260516-04' },
  { id: 'PAY-0515-001', claimId: 'CLM-84515', payer: 'State Plan', date: '2026-05-15', type: 'Check', claims: 3, gross: 1018.6, adjustments: -78.3, status: 'Posted', remittance: 'CHK-839944' },
  { id: 'PAY-0514-001', claimId: 'CLM-84514', payer: 'Medicaid', date: '2026-05-14', type: 'EFT', claims: 4, gross: 1760.2, adjustments: -95, status: 'Posted', remittance: 'ERA-20260514-01' },
  { id: 'PAY-0513-001', claimId: 'CLM-84513', payer: 'Private Insurance', date: '2026-05-13', type: 'EFT', claims: 3, gross: 1095.35, adjustments: -54.75, status: 'Pending', remittance: 'ERA-20260513-02' },
  { id: 'PAY-0512-001', claimId: 'CLM-84512', payer: 'Medicaid', date: '2026-05-12', type: 'EFT', claims: 5, gross: 2250, adjustments: -130, status: 'Posted', remittance: 'ERA-20260512-03' },
]

const payerSummary = [
  { payer: 'Medicaid', amount: '$10,845.30', percent: '73.0%', color: 'bg-blue-600' },
  { payer: 'State Plan', amount: '$2,430.65', percent: '16.4%', color: 'bg-lime-500' },
  { payer: 'Private Insurance', amount: '$1,125.80', percent: '7.6%', color: 'bg-emerald-500' },
  { payer: 'Other', amount: '$455.00', percent: '3.0%', color: 'bg-indigo-500' },
]

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

function formatDate(date: string) {
  return new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }).format(new Date(`${date}T00:00:00`))
}

function downloadCsv(payments: Payment[]) {
  const rows = [
    ['Payment ID', 'Claim ID', 'Payer', 'Payment Date', 'Payment Type', 'Claims', 'Gross Amount', 'Adjustments', 'Net Amount', 'Status', 'Remittance'],
    ...payments.map((payment) => [
      payment.id,
      payment.claimId,
      payment.payer,
      payment.date,
      payment.type,
      String(payment.claims),
      payment.gross.toFixed(2),
      payment.adjustments.toFixed(2),
      (payment.gross + payment.adjustments).toFixed(2),
      payment.status,
      payment.remittance,
    ]),
  ]
  const csv = rows.map((row) => row.map((field) => `"${field.replace(/"/g, '""')}"`).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'true-care-payment-report.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function printReceipt(payment: Payment) {
  const receiptWindow = window.open('', '_blank', 'width=640,height=720')
  if (!receiptWindow) {
    window.alert('Allow pop-ups to print the payment receipt.')
    return
  }
  const net = money.format(payment.gross + payment.adjustments)
  receiptWindow.document.write(`<!doctype html><html><head><title>Receipt ${payment.id}</title></head><body><main><h1>True Care System</h1><h2>Payment receipt</h2><hr><dl><dt>Payment ID</dt><dd>${payment.id}</dd><dt>Claim ID</dt><dd>${payment.claimId}</dd><dt>Payer</dt><dd>${payment.payer}</dd><dt>Payment date</dt><dd>${formatDate(payment.date)}</dd><dt>Payment type</dt><dd>${payment.type}</dd><dt>Claims</dt><dd>${payment.claims}</dd><dt>Gross amount</dt><dd>${money.format(payment.gross)}</dd><dt>Adjustments</dt><dd>${money.format(payment.adjustments)}</dd><dt>Net amount</dt><dd><strong>${net}</strong></dd><dt>Remittance</dt><dd>${payment.remittance}</dd></dl><hr><p>Thank you. Keep this receipt for your records.</p></main><script>window.onload=()=>window.print()</script></body></html>`)
  receiptWindow.document.close()
}

function PaymentsTrend() {
  return (
    <section className="rounded-xl border border-[#e7eaf0] bg-white p-3.5 shadow-sm sm:p-4" aria-labelledby="payment-trend-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="payment-trend-title" className="m-0 text-[11px] font-bold text-[#1d2942]">Payment Trend (Last 6 Weeks)</h2>
        <button className="flex items-center gap-2 rounded-md border border-[#e7eaf0] px-2.5 py-1.5 text-[9px] text-[#36435a]">Amount <ChevronDown size={11} /></button>
      </div>
      <div className="mt-3 flex h-[168px] sm:h-[194px]">
        <div className="flex w-10 shrink-0 flex-col justify-between pb-5 pt-1 text-[8px] text-[#758096]" aria-hidden="true">
          {['$4K', '$3K', '$2K', '$1K', '$0'].map((value) => <span key={value}>{value}</span>)}
        </div>
        <div className="min-w-0 flex-1">
          <svg className="h-[calc(100%-20px)] w-full" viewBox="0 0 640 160" preserveAspectRatio="none" role="img" aria-label="Payment trend over six weeks: 2,134 dollars, 2,413 dollars, 1,987 dollars, 2,896 dollars, 2,806 dollars, and 2,620 dollars">
            <defs>
              <linearGradient id="payment-trend-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity=".22" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity=".02" />
              </linearGradient>
            </defs>
            {[8, 42, 76, 110, 144].map((y) => <line key={y} x1="0" x2="640" y1={y} y2={y} stroke="#e9edf3" strokeWidth="1" />)}
            <path d="M22 86 L140 73 L258 91 L376 55 L494 58 L612 64 L612 144 L22 144 Z" fill="url(#payment-trend-fill)" />
            <path d="M22 86 L140 73 L258 91 L376 55 L494 58 L612 64" fill="none" stroke="#2472e8" strokeWidth="2.5" />
            {[
              { x: 22, y: 86, label: '$2,134.50' },
              { x: 140, y: 73, label: '$2,412.75' },
              { x: 258, y: 91, label: '$1,987.20' },
              { x: 376, y: 55, label: '$2,895.60' },
              { x: 494, y: 58, label: '$2,806.30' },
              { x: 612, y: 64, label: '$2,620.40' },
            ].map((point) => (
              <g key={point.label}>
                <circle cx={point.x} cy={point.y} r="3" fill="#2472e8" />
                <text x={point.x} y={point.y - 11} textAnchor="middle" fill="#29344d" fontSize="9" fontWeight="600">{point.label}</text>
              </g>
            ))}
          </svg>
          <div className="flex justify-between gap-1 text-[7px] text-[#798398] sm:text-[8px]" aria-hidden="true">
            {['Apr 13 - Apr 19', 'Apr 20 - Apr 26', 'Apr 27 - May 3', 'May 4 - May 10', 'May 11 - May 17', 'May 18 - May 24'].map((label) => <span key={label} className="text-center">{label}</span>)}
          </div>
        </div>
      </div>
    </section>
  )
}

function PayerSummary() {
  return (
    <section className="rounded-xl border border-[#e7eaf0] bg-white p-3.5 shadow-sm sm:p-4" aria-labelledby="payer-summary-title">
      <h2 id="payer-summary-title" className="m-0 text-[11px] font-bold text-[#1d2942]">Payment Summary by Payer</h2>
      <div className="mt-3 grid grid-cols-[132px_1fr] items-center gap-3 sm:grid-cols-[160px_1fr]">
        <div className="relative mx-auto grid size-[124px] place-items-center sm:size-[148px]">
          <svg viewBox="0 0 160 160" className="size-full -rotate-90" role="img" aria-label="Payments by payer: Medicaid 73 percent, State Plan 16.4 percent, Private Insurance 7.6 percent, Other 3 percent">
            <circle cx="80" cy="80" r="57" fill="none" stroke="#edf0f5" strokeWidth="19" />
            <circle cx="80" cy="80" r="57" fill="none" stroke="#1764e8" strokeWidth="19" strokeDasharray="261 358" strokeDashoffset="0" />
            <circle cx="80" cy="80" r="57" fill="none" stroke="#b3bd1a" strokeWidth="19" strokeDasharray="59 358" strokeDashoffset="-261" />
            <circle cx="80" cy="80" r="57" fill="none" stroke="#16b77c" strokeWidth="19" strokeDasharray="27 358" strokeDashoffset="-320" />
            <circle cx="80" cy="80" r="57" fill="none" stroke="#6366df" strokeWidth="19" strokeDasharray="11 358" strokeDashoffset="-347" />
          </svg>
          <div className="absolute text-center">
            <span className="block text-[9px] text-[#717d91]">Total</span>
            <strong className="mt-0.5 block text-[13px] font-bold text-[#202c47]">$14,856.75</strong>
          </div>
        </div>
        <div className="space-y-2.5">
          {payerSummary.map(({ payer, amount, percent, color }) => (
            <div key={payer} className="grid grid-cols-[1fr_auto] items-center gap-1 text-[8px] sm:grid-cols-[1fr_auto_auto] sm:gap-3 sm:text-[9px]">
              <span className="flex min-w-0 items-center gap-1.5 text-[#3d4960]"><span className={`size-2 shrink-0 rounded-full ${color}`} />{payer}</span>
              <strong className="text-right font-semibold text-[#313d55]">{amount}</strong>
              <span className="hidden text-right text-[#778196] sm:block">{percent}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-[#e9edf2] pt-2 text-[8px] font-bold text-[#29354d] sm:text-[9px]"><span>Total Payments</span><span>$14,856.75</span></div>
        </div>
      </div>
    </section>
  )
}

function BillingDashboard({
  onBack,
  onLogout,
  onPatients,
  onAppointments,
  onPharmacy,
  onLaboratory,
  onMedicalRecords,
  onReports,
}: {
  onBack: () => void
  onLogout?: () => void
  onPatients: () => void
  onAppointments: () => void
  onPharmacy: () => void
  onLaboratory: () => void
  onMedicalRecords: () => void
  onReports: () => void
}) {
  const [payments, setPayments] = useState(isLocalDemoMode ? initialPayments : [])
  const [apiError, setApiError] = useState('')
  const [search, setSearch] = useState('')
  const [startDate, setStartDate] = useState('2026-05-01')
  const [endDate, setEndDate] = useState('2026-05-26')
  const [payer, setPayer] = useState('All Payers')
  const [paymentType, setPaymentType] = useState('All Payment Types')
  const [page, setPage] = useState(1)
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [status, setStatus] = useState('All Statuses')
  const pageSize = 5

  useEffect(() => {
    billingService.payments({ limit: 100 }).then((rows) => {
      setPayments(rows.map((payment: ApiPayment) => {
        const method = payment.method.toLowerCase()
        const type: Payment['type'] = ['eft', 'bank_transfer'].includes(method)
          ? 'EFT'
          : method === 'check'
            ? 'Check'
            : ['card', 'credit_card'].includes(method)
              ? 'Credit Card'
              : method === 'cash'
                ? 'Cash'
                : method === 'insurance'
                  ? 'Insurance'
                  : 'Other'
        const timestamp = payment.paidAt ?? payment.createdAt ?? new Date().toISOString()
        return {
          id: payment.paymentNumber,
          claimId: payment.invoiceNumber ?? payment.claimReference ?? `INV-${payment.invoiceId ?? '—'}`,
          payer: payment.payer ?? (`${payment.patientFirstName ?? ''} ${payment.patientLastName ?? ''}`.trim() || 'Patient'),
          date: timestamp.slice(0, 10),
          type,
          claims: 1,
          gross: Number(payment.amount),
          adjustments: -Number(payment.adjustmentAmount ?? 0),
          status: ['posted', 'completed'].includes(payment.status.toLowerCase()) ? 'Posted' : 'Pending',
          remittance: payment.remittanceNumber ?? payment.paymentNumber,
        }
      }))
      setApiError('')
    }).catch((error: unknown) => {
      setApiError(error instanceof Error ? error.message : 'Could not load payment records.')
    })
  }, [])

  const filteredPayments = useMemo(() => payments.filter((payment) => {
    const matchesSearch = `${payment.id} ${payment.claimId} ${payment.payer} ${payment.remittance}`.toLowerCase().includes(search.toLowerCase())
    const matchesDate = (!startDate || payment.date >= startDate) && (!endDate || payment.date <= endDate)
    const matchesPayer = payer === 'All Payers' || payment.payer === payer
    const matchesType = paymentType === 'All Payment Types' || payment.type === paymentType
    const matchesStatus = status === 'All Statuses' || payment.status === status
    return matchesSearch && matchesDate && matchesPayer && matchesType && matchesStatus
  }), [endDate, payer, paymentType, payments, search, startDate, status])

  const pageCount = Math.max(1, Math.ceil(filteredPayments.length / pageSize))
  const pagePayments = filteredPayments.slice((page - 1) * pageSize, page * pageSize)

  function resetFilters() {
    setSearch('')
    setStartDate('2026-05-01')
    setEndDate('2026-05-26')
    setPayer('All Payers')
    setPaymentType('All Payment Types')
    setStatus('All Statuses')
    setPage(1)
  }

  function navigate(label: string) {
    if (label === 'Admin' || label === 'Home') onBack()
    if (label === 'Patients' || label === 'Individual') onPatients()
    if (label === 'Schedule' || label === 'Appointments') onAppointments()
    if (label === 'Medication' || label === 'Pharmacy') onPharmacy()
    if (label === 'Laboratory') onLaboratory()
    if (label === 'Records') onMedicalRecords()
    if (label === 'Reports') onReports()
  }

  return (
    <div className="min-h-screen bg-[#f7f8fb] font-sans text-[#26324a]">
      <header className="sticky top-0 z-30 flex min-h-[58px] items-center gap-4 bg-[#071b56] px-3 text-white shadow-md sm:px-5">
        <button onClick={onBack} className="flex h-[48px] w-[98px] shrink-0 flex-col items-center justify-center rounded-md border border-white/15 bg-white text-[#17376d]" aria-label="True Care home">
          <span className="flex items-center gap-1 text-[16px] font-black tracking-tight"><Heart size={17} fill="#1675bf" className="text-[#1675bf]" />TRUE CARE</span>
          <span className="text-[6px] font-semibold tracking-[1px]">SYSTEM</span>
        </button>
        <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-[9px] font-semibold sm:gap-2 sm:text-[10px]" aria-label="Hospital modules">
          {[
            ['Services', 'Laboratory'],
            ['Individual', 'Patients'],
            ['Employees', 'Admin'],
            ['Schedule', 'Appointments'],
            ['Medication', 'Pharmacy'],
            ['Authorizations', 'Records'],
            ['Reports', 'Reports'],
            ['Visited Maintenance', 'Records'],
            ['House Management', 'Admin'],
            ['Time Keeping', 'Admin'],
            ['Payroll', 'Billing'],
            ['Admin', 'Admin'],
          ].map(([label, target]) => (
            <button key={label} onClick={() => target === 'Billing' ? undefined : navigate(target)} aria-current={label === 'Payroll' ? 'page' : undefined} className={`shrink-0 rounded-md px-2 py-2 transition hover:bg-white/10 ${label === 'Payroll' ? 'bg-white font-bold text-[#152954]' : 'text-white/90'}`}>{label}{['Services', 'Individual', 'Employees', 'Medication', 'Reports', 'Payroll', 'Admin'].includes(label) && <ChevronDown size={9} className="ml-1 inline" />}</button>
          ))}
        </nav>
        <button onClick={onLogout ?? onBack} className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/40 text-white hover:bg-red-500/20" aria-label="Sign out accountant"><LogOut size={14} /></button>
      </header>

      <main className="mx-auto max-w-[1480px] px-3 pb-8 pt-4 sm:px-5 lg:px-7">
        {apiError && <p role="alert" className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] text-rose-700">{apiError}</p>}
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-1 text-[9px] font-semibold text-[#1b59c4]">Billing Module</div>
            <h1 className="m-0 text-[21px] font-extrabold tracking-tight text-[#172442] sm:text-[24px]">Step 9 · Payments</h1>
            <p className="mb-0 mt-1 text-[10px] text-[#67738a]">Track received payments and remittance.</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => downloadCsv(filteredPayments)} className="flex items-center gap-1.5 rounded-md border border-[#dce2ec] bg-white px-3 py-2 text-[9px] font-semibold text-[#2c3b59] shadow-sm transition hover:bg-[#f5f7fb]"><ArrowDownToLine size={12} />Download Report</button>
            <div className="relative">
              <button onClick={() => setExportOpen(!exportOpen)} aria-expanded={exportOpen} className="flex items-center gap-2 rounded-md bg-[#155ce3] px-3 py-2 text-[9px] font-semibold text-white shadow-sm transition hover:bg-[#0e4fc9]">Export <ChevronDown size={11} /></button>
              {exportOpen && <div className="absolute right-0 top-full z-20 mt-1 w-36 rounded-md border border-[#e0e5ee] bg-white p-1 shadow-lg">
                <button onClick={() => { downloadCsv(filteredPayments); setExportOpen(false) }} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-[9px] text-[#33415b] hover:bg-[#f3f6fa]"><FileText size={12} />Export as CSV</button>
                <button onClick={() => { window.print(); setExportOpen(false) }} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-[9px] text-[#33415b] hover:bg-[#f3f6fa]"><Receipt size={12} />Print report</button>
              </div>}
            </div>
          </div>
        </div>

        <section className="mb-3 grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-5" aria-label="Payment summary">
          {[
            { label: 'Total Payments', value: '$14,856.75', trend: '▲ 12.4%', note: 'vs last 30 days', icon: CreditCard, tone: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Paid Claims', value: '28', trend: '▲ 16.7%', note: 'vs last 30 days', icon: ShieldCheck, tone: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Pending Payments', value: '12', trend: '▼ -7.7%', note: 'vs last 30 days', icon: CalendarDays, tone: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Adjustments', value: '-$865.40', trend: '▼ -5.6%', note: 'vs last 30 days', icon: CircleDollarSign, tone: 'text-purple-600', bg: 'bg-purple-50' },
            { label: 'Net Received', value: '$13,991.35', trend: '', note: 'After adjustments', icon: Receipt, tone: 'text-blue-600', bg: 'bg-blue-50' },
          ].map(({ label, value, trend, note, icon: Icon, tone, bg }) => (
            <article key={label} className="flex min-h-[79px] items-center gap-3 rounded-xl border border-[#e7eaf0] bg-white px-3 py-2.5 shadow-sm">
              <span className={`grid size-9 shrink-0 place-items-center rounded-full ${bg} ${tone}`}><Icon size={17} /></span>
              <div className="min-w-0">
                <div className="truncate text-[8px] font-semibold text-[#68748a]">{label}</div>
                <strong className="mt-0.5 block truncate text-[17px] font-extrabold leading-tight text-[#172442]">{value}</strong>
                <div className="mt-1 flex flex-wrap gap-x-1 text-[7px]"><span className={trend.includes('▼') ? 'font-semibold text-red-600' : 'font-semibold text-emerald-600'}>{trend}</span><span className="text-[#778196]">{note}</span></div>
              </div>
            </article>
          ))}
        </section>

        <section className="mb-3 grid gap-2 rounded-xl border border-[#e7eaf0] bg-white p-2.5 shadow-sm sm:grid-cols-[minmax(190px,1.5fr)_minmax(130px,1fr)_minmax(120px,0.8fr)_minmax(130px,0.9fr)_auto_auto] sm:items-center">
          <label className="flex h-8 items-center gap-2 rounded-md border border-[#e4e8ef] px-2.5 text-[#7b869a]">
            <Search size={12} /><span className="sr-only">Search payment records</span>
            <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search by Payment ID, Payer, or Claim ID..." className="min-w-0 flex-1 bg-transparent text-[9px] text-[#37435b] outline-none placeholder:text-[#929bad]" />
          </label>
          <label className="flex h-8 items-center gap-1.5 rounded-md border border-[#e4e8ef] px-2 text-[8px] text-[#35415a]">
            <CalendarDays size={12} className="shrink-0 text-[#4c5870]" /><span className="sr-only">Start date</span>
            <input aria-label="Start date" type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); setPage(1) }} className="min-w-0 flex-1 bg-transparent text-[8px] outline-none" />
            <span>–</span>
            <input aria-label="End date" type="date" value={endDate} onChange={(event) => { setEndDate(event.target.value); setPage(1) }} className="min-w-0 flex-1 bg-transparent text-[8px] outline-none" />
          </label>
          <select aria-label="Filter by payer" value={payer} onChange={(event) => { setPayer(event.target.value); setPage(1) }} className="h-8 rounded-md border border-[#e4e8ef] bg-white px-2 text-[9px] text-[#35415a] outline-none">
            {['All Payers', 'Medicaid', 'State Plan', 'Private Insurance', 'Other'].map((option) => <option key={option}>{option}</option>)}
          </select>
          <select aria-label="Filter by payment type" value={paymentType} onChange={(event) => { setPaymentType(event.target.value); setPage(1) }} className="h-8 rounded-md border border-[#e4e8ef] bg-white px-2 text-[9px] text-[#35415a] outline-none">
            {['All Payment Types', 'EFT', 'Check', 'Credit Card', 'Cash', 'Insurance', 'Other'].map((option) => <option key={option}>{option}</option>)}
          </select>
          <button onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} className="flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#e4e8ef] px-3 text-[9px] font-semibold text-[#34415c] hover:bg-[#f7f9fc]"><Filter size={12} />Filters</button>
          <button onClick={resetFilters} className="h-8 px-2 text-[9px] font-semibold text-[#155ce3] hover:underline">Reset</button>
          {filtersOpen && (
            <label className="flex h-8 items-center gap-2 rounded-md border border-[#e4e8ef] px-2.5 text-[9px] text-[#35415a] sm:col-span-2 sm:col-start-5">
              Payment status
              <select aria-label="Filter by payment status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} className="ml-auto bg-transparent outline-none">
                {['All Statuses', 'Posted', 'Pending'].map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
          )}
        </section>

        <section className="mb-3 grid gap-3 xl:grid-cols-[1.25fr_0.95fr]">
          <PaymentsTrend />
          <PayerSummary />
        </section>

        <section className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(250px,0.72fr)]">
          <div className="overflow-hidden rounded-xl border border-[#e7eaf0] bg-white shadow-sm">
            <div className="flex items-center justify-between gap-2 px-3.5 py-3">
              <h2 className="m-0 text-[11px] font-bold text-[#1d2942]">Recent Payments</h2>
              <span className="text-[8px] text-[#7b869a]">{filteredPayments.length} records</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] border-collapse text-left">
                <thead><tr className="bg-[#f7f8fb] text-[7px] font-bold uppercase tracking-wide text-[#727e93]">
                  <th className="px-3 py-2.5">Payment ID</th><th className="px-2 py-2.5">Payer</th><th className="px-2 py-2.5">Payment Date</th><th className="px-2 py-2.5">Payment Type</th><th className="px-2 py-2.5"># of Claims</th><th className="px-2 py-2.5 text-right">Gross Amount</th><th className="px-2 py-2.5 text-right">Adjustments</th><th className="px-2 py-2.5 text-right">Net Amount</th><th className="px-2 py-2.5">Status</th><th className="px-2 py-2.5">Remittance</th><th className="px-2 py-2.5"></th>
                </tr></thead>
                <tbody>
                  {pagePayments.map((payment) => (
                    <tr key={payment.id} className="border-t border-[#edf0f4] text-[8px] text-[#35415a] hover:bg-[#fbfcfe]">
                      <td className="px-3 py-2.5 font-bold text-[#155cc9]">{payment.id}</td>
                      <td className="px-2 py-2.5">{payment.payer}</td>
                      <td className="px-2 py-2.5">{formatDate(payment.date)}</td>
                      <td className="px-2 py-2.5">{payment.type}</td>
                      <td className="px-2 py-2.5 text-center">{payment.claims}</td>
                      <td className="px-2 py-2.5 text-right">{money.format(payment.gross)}</td>
                      <td className="px-2 py-2.5 text-right">{money.format(payment.adjustments)}</td>
                      <td className="px-2 py-2.5 text-right font-bold">{money.format(payment.gross + payment.adjustments)}</td>
                      <td className="px-2 py-2.5"><span className={`rounded px-2 py-1 font-semibold ${payment.status === 'Posted' ? 'bg-[#e6f5eb] text-[#25834a]' : 'bg-[#fff4dd] text-[#9b741e]'}`}>{payment.status}</span></td>
                      <td className="px-2 py-2.5"><button onClick={() => setSelectedPayment(payment)} className="flex items-center gap-1 rounded border border-[#e4e9f2] px-2 py-1 text-[#2362c4] hover:bg-[#f3f7ff]"><FileText size={10} />View</button></td>
                      <td className="px-2 py-2.5"><button onClick={() => printReceipt(payment)} className="grid size-6 place-items-center rounded text-[#66738a] hover:bg-[#eef2f8]" aria-label={`Print receipt for ${payment.id}`}><MoreHorizontal size={13} /></button></td>
                    </tr>
                  ))}
                  {pagePayments.length === 0 && <tr><td colSpan={11} className="px-4 py-8 text-center text-[10px] text-[#7b869a]">No payments match these filters.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-[8px] text-[#727e93]">
              <span>Showing {filteredPayments.length ? (page - 1) * pageSize + 1 : 0} to {Math.min(page * pageSize, filteredPayments.length)} of {filteredPayments.length} entries</span>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} aria-label="Previous page" className="grid size-6 place-items-center rounded border border-[#e7eaf0] disabled:opacity-40"><ChevronLeft size={12} /></button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => <button key={pageNumber} onClick={() => setPage(pageNumber)} aria-current={page === pageNumber ? 'page' : undefined} className={`grid size-6 place-items-center rounded border text-[8px] ${page === pageNumber ? 'border-[#155ce3] bg-[#155ce3] font-bold text-white' : 'border-[#e7eaf0] text-[#59657b] hover:bg-[#f5f7fb]'}`}>{pageNumber}</button>)}
                <button onClick={() => setPage(Math.min(pageCount, page + 1))} disabled={page === pageCount} aria-label="Next page" className="grid size-6 place-items-center rounded border border-[#e7eaf0] disabled:opacity-40"><ChevronRight size={12} /></button>
              </div>
            </div>
          </div>

          <aside className="rounded-xl border border-[#e7eaf0] bg-white p-3.5 shadow-sm">
            <h2 className="m-0 text-[11px] font-bold text-[#1d2942]">Remittance &amp; Reconciliation</h2>
            <dl className="mt-3 space-y-2 text-[9px]">
              <div className="flex justify-between gap-2"><dt className="text-[#66738a]">Total Payments (Gross)</dt><dd className="m-0 font-semibold text-[#29354d]">$14,856.75</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-[#66738a]">Total Adjustments</dt><dd className="m-0 font-semibold text-[#29354d]">-$865.40</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-[#66738a]">Net Payments Received</dt><dd className="m-0 font-semibold text-[#29354d]">$13,991.35</dd></div>
              <div className="flex justify-between gap-2 border-b border-[#e9edf2] pb-2"><dt className="text-[#66738a]">Expected Payments</dt><dd className="m-0 font-semibold text-[#29354d]">$13,750.00</dd></div>
              <div className="flex justify-between gap-2 pt-1"><dt className="text-[#66738a]">Variance</dt><dd className="m-0 font-bold text-emerald-600">$241.35</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-[#66738a]">Variance %</dt><dd className="m-0 font-bold text-emerald-600">1.76%</dd></div>
            </dl>
            <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-[#d9efe1] bg-[#f1faf4] px-3 py-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#def3e5] text-[#28844a]"><ShieldCheck size={17} /></span>
              <div><strong className="block text-[9px] text-[#267442]">All payments are balanced.</strong><span className="mt-0.5 block text-[8px] text-[#5f826b]">Great job!</span></div>
            </div>
          </aside>
        </section>
      </main>

      {selectedPayment && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#101a2b]/50 p-4" onClick={() => setSelectedPayment(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="payment-detail-title" onClick={(event) => event.stopPropagation()} className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div><h2 id="payment-detail-title" className="m-0 text-base font-bold text-[#1d2942]">Payment details</h2><p className="mb-0 mt-1 text-[10px] text-[#758096]">{selectedPayment.id}</p></div>
              <button onClick={() => setSelectedPayment(null)} aria-label="Close payment details" className="grid size-7 place-items-center rounded-md text-[#758096] hover:bg-[#f0f3f8]"><X size={15} /></button>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[10px]">
              <div><dt className="text-[#758096]">Payer</dt><dd className="mb-0 mt-0.5 font-semibold text-[#29354d]">{selectedPayment.payer}</dd></div>
              <div><dt className="text-[#758096]">Claim ID</dt><dd className="mb-0 mt-0.5 font-semibold text-[#29354d]">{selectedPayment.claimId}</dd></div>
              <div><dt className="text-[#758096]">Date</dt><dd className="mb-0 mt-0.5 font-semibold text-[#29354d]">{formatDate(selectedPayment.date)}</dd></div>
              <div><dt className="text-[#758096]">Payment type</dt><dd className="mb-0 mt-0.5 font-semibold text-[#29354d]">{selectedPayment.type}</dd></div>
              <div><dt className="text-[#758096]">Claims</dt><dd className="mb-0 mt-0.5 font-semibold text-[#29354d]">{selectedPayment.claims}</dd></div>
              <div><dt className="text-[#758096]">Gross amount</dt><dd className="mb-0 mt-0.5 font-semibold text-[#29354d]">{money.format(selectedPayment.gross)}</dd></div>
              <div><dt className="text-[#758096]">Adjustments</dt><dd className="mb-0 mt-0.5 font-semibold text-[#29354d]">{money.format(selectedPayment.adjustments)}</dd></div>
              <div><dt className="text-[#758096]">Net amount</dt><dd className="mb-0 mt-0.5 font-bold text-[#155ce3]">{money.format(selectedPayment.gross + selectedPayment.adjustments)}</dd></div>
              <div><dt className="text-[#758096]">Remittance</dt><dd className="mb-0 mt-0.5 font-semibold text-[#29354d]">{selectedPayment.remittance}</dd></div>
            </dl>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setSelectedPayment(null)} className="rounded-md border border-[#e0e5ec] px-3 py-2 text-[9px] font-semibold text-[#526078] hover:bg-[#f7f8fb]">Close</button>
              <button onClick={() => printReceipt(selectedPayment)} className="flex items-center gap-1.5 rounded-md bg-[#155ce3] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#0e4fc9]"><ArrowDownToLine size={12} />Print receipt</button>
            </div>
          </section>
        </div>
      )}
      <button onClick={onBack} className="fixed bottom-4 left-4 z-20 flex items-center gap-1.5 rounded-full border border-[#dce2ec] bg-white px-3 py-2 text-[9px] font-semibold text-[#526078] shadow-lg hover:bg-[#f6f8fb]"><ArrowLeft size={12} />Hospital dashboard</button>
    </div>
  )
}

export default BillingDashboard
