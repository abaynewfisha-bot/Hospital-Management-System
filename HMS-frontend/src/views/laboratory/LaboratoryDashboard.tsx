import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bell,
  Bed,
  CalendarDays,
  Check,
  ClipboardList,
  Clock3,
  Eye,
  FileText,
  FlaskConical,
  Home,
  Microscope,
  Pill,
  Plus,
  Search,
  Settings,
  Trash2,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { laboratoryService } from '../../services/pharmacyService'
import { isLocalDemoMode } from '../../services/api'
import { patientService } from '../../services/patientService'
import { doctorService } from '../../services/doctorService'
import type { LabOrder as ApiLabOrder } from '../../models/pharmacy'
import type { Patient } from '../../models/patient'
import type { Doctor } from '../../models/doctor'

type TestStatus = 'Pending' | 'In progress' | 'Completed'
type LabTest = {
  id: string
  itemId?: number
  orderId?: number
  name: string
  patient: string
  patientId: string
  testType: string
  orderedBy: string
  orderedDate: string
  sampleDate: string
  status: TestStatus
  priority: 'Urgent' | 'Routine'
  result: string
  referenceRange: string
}

function mapOrders(orders: ApiLabOrder[]): LabTest[] {
  return orders.flatMap((order) => {
    if (order.status === 'cancelled') return []
    const orderStatus: TestStatus = order.status === 'completed'
      ? 'Completed'
      : ['collected', 'in_progress'].includes(order.status) ? 'In progress' : 'Pending'
    return (order.items ?? []).map((item) => ({
      id: String(item.id),
      itemId: item.id,
      orderId: order.id,
      name: item.testName,
      patient: `${order.patientFirstName ?? ''} ${order.patientLastName ?? ''}`.trim() || 'Patient',
      patientId: order.patientNumber ?? String(order.patientId),
      testType: item.category,
      orderedBy: `${order.doctorFirstName ?? ''} ${order.doctorLastName ?? ''}`.trim() || 'Doctor',
      orderedDate: order.requestedAt.slice(0, 10),
      sampleDate: order.collectedAt?.slice(0, 10) ?? order.requestedAt.slice(0, 10),
      status: item.status === 'completed' ? 'Completed' : orderStatus,
      priority: order.priority === 'urgent' ? 'Urgent' : 'Routine',
      result: item.resultValue ?? '',
      referenceRange: item.referenceRange ?? '',
    }))
  })
}
type LabModal =
  | { kind: 'order' }
  | { kind: 'details'; test: LabTest }
  | { kind: 'result'; test: LabTest }
  | null

const initialTests: LabTest[] = [
  {
    id: 'LAB-10482',
    name: 'MRI of the right knee',
    patient: 'Sophia Rodriguez',
    patientId: 'P1751894849100',
    testType: 'Imaging',
    orderedBy: 'Dr. Edward Jenner',
    orderedDate: '2025-09-18',
    sampleDate: '2025-09-18',
    status: 'Completed',
    priority: 'Urgent',
    result: 'No acute fracture. Mild joint effusion; correlate with clinical findings.',
    referenceRange: 'Radiologist review',
  },
  {
    id: 'LAB-10481',
    name: 'MRI of the Brain',
    patient: 'Emily Chen',
    patientId: 'P-003-EC',
    testType: 'Radiology',
    orderedBy: 'Dr. Elena Rodriguez',
    orderedDate: '2025-09-15',
    sampleDate: '2025-09-18',
    status: 'In progress',
    priority: 'Urgent',
    result: '',
    referenceRange: '',
  },
  {
    id: 'LAB-10480',
    name: 'Comprehensive Metabolic Panel (CMP)',
    patient: 'James Wilson',
    patientId: 'P-108-JW',
    testType: 'Chemistry',
    orderedBy: 'Dr. Edward Jenner',
    orderedDate: '2025-09-17',
    sampleDate: '2025-09-19',
    status: 'Pending',
    priority: 'Routine',
    result: '',
    referenceRange: '',
  },
  {
    id: 'LAB-10479',
    name: 'Complete Blood Count (CBC)',
    patient: 'Olivia Martin',
    patientId: 'P-221-OM',
    testType: 'Hematology',
    orderedBy: 'Dr. Priya Patel',
    orderedDate: '2025-09-17',
    sampleDate: '2025-09-19',
    status: 'Pending',
    priority: 'Urgent',
    result: '',
    referenceRange: '',
  },
  {
    id: 'LAB-10478',
    name: 'Thyroid Function Panel',
    patient: 'Ethan Davis',
    patientId: 'P-309-ED',
    testType: 'Endocrinology',
    orderedBy: 'Dr. Elena Rodriguez',
    orderedDate: '2025-09-16',
    sampleDate: '2025-09-20',
    status: 'Pending',
    priority: 'Routine',
    result: '',
    referenceRange: '',
  },
]

const navigation = [
  { label: 'Dashboard', icon: Home },
  { label: 'Patients', icon: Users },
  { label: 'Doctors', icon: UserRound },
  { label: 'Appointments', icon: CalendarDays },
  { label: 'Pharmacy', icon: Pill },
  { label: 'Medical Records', icon: ClipboardList },
  { label: 'Blood Bank', icon: Activity },
  { label: 'Beds', icon: Bed },
  { label: 'Lab Tests', icon: Activity },
  { label: 'Reports', icon: FileText },
  { label: 'Billing', icon: ClipboardList },
]

const medicalFileNavigation = ['Discharged Patients', 'Patient Transfers', 'User Management']

const moduleDescriptions: Record<string, string> = {
  Patients: 'Patient profiles, demographics and care history.',
  Doctors: 'Clinical staff directory and provider information.',
  Appointments: 'Appointment schedules and visit coordination.',
  'Blood Bank': 'Blood inventory, donations and transfusion records.',
  Beds: 'Bed availability and inpatient occupancy.',
  Reports: 'Hospital activity and operational summaries.',
  Billing: 'Patient invoices, balances and payment records.',
  'Discharged Patients': 'Discharge records and follow-up status.',
  'Patient Transfers': 'Transfer requests and patient movement.',
  'User Management': 'Accounts, roles and system access.',
}

function statusStyle(status: TestStatus) {
  if (status === 'Completed') return 'bg-[#e6f4eb] text-[#18814f]'
  if (status === 'In progress') return 'bg-[#e7f2fc] text-[#2773a8]'
  return 'bg-[#fff5dc] text-[#9b741e]'
}

function TestCard({
  test,
  onDetails,
  onResults,
  onCollect,
  onDelete,
}: {
  test: LabTest
  onDetails: () => void
  onResults: () => void
  onCollect: () => void
  onDelete: () => void
}) {
  return (
    <article className="rounded-lg border border-[#e4e8eb] bg-white p-3.5 shadow-sm transition hover:border-[#cbd6db] sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="m-0 text-[13px] font-semibold text-[#303a40]">{test.name}</h3>
            <span className={`rounded-full px-2 py-1 text-[8px] font-semibold lowercase ${statusStyle(test.status)}`}>{test.status}</span>
            <span className={`rounded-full px-2 py-1 text-[8px] font-semibold lowercase ${test.priority === 'Urgent' ? 'bg-[#fde8e8] text-[#c65353]' : 'border border-[#e3e7e9] bg-[#f7f8f9] text-[#707b81]'}`}>{test.priority}</span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div><span className="block text-[9px] font-medium text-[#38434a]">Patient</span><span className="mt-0.5 block text-[10px] text-[#78848b]">{test.patient}</span><span className="block text-[9px] text-[#9aa4aa]">{test.patientId}</span></div>
            <div><span className="block text-[9px] font-medium text-[#38434a]">Test Type</span><span className="mt-0.5 block text-[10px] text-[#78848b]">{test.testType}</span></div>
            <div><span className="block text-[9px] font-medium text-[#38434a]">Ordered By</span><span className="mt-0.5 block text-[10px] text-[#78848b]">{test.orderedBy}</span><span className="block text-[9px] text-[#9aa4aa]">{test.orderedDate}</span></div>
            <div><span className="block text-[9px] font-medium text-[#38434a]">Sample Date</span><span className="mt-0.5 block text-[10px] text-[#78848b]">{test.sampleDate}</span></div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <button onClick={onDetails} className="flex items-center gap-1.5 rounded-md border border-[#e5e9ec] px-2.5 py-2 text-[9px] font-medium text-[#46545b] transition hover:bg-[#f5f7f8]"><Eye size={12} />View Details</button>
          {test.status === 'In progress' && <button onClick={onResults} className="flex items-center gap-1.5 rounded-md bg-[#1174c2] px-2.5 py-2 text-[9px] font-semibold text-white transition hover:bg-[#0e64a8]"><FileText size={12} />Enter Results</button>}
          {test.status === 'Pending' && <button onClick={onCollect} className="flex items-center gap-1.5 rounded-md bg-[#1174c2] px-2.5 py-2 text-[9px] font-semibold text-white transition hover:bg-[#0e64a8]"><Check size={12} />Collect Sample</button>}
          <button onClick={onDelete} className="flex items-center gap-1.5 rounded-md bg-[#e44e4e] px-2.5 py-2 text-[9px] font-semibold text-white transition hover:bg-[#cb3d3d]"><Trash2 size={12} />Delete</button>
        </div>
      </div>
      {test.status === 'Completed' && test.result && (
        <div className="mt-3 rounded-md bg-[#f5f9f6] px-3 py-2 text-[10px] text-[#53665b]">
          <strong className="mr-1 text-[#315843]">Result:</strong>{test.result}
        </div>
      )}
    </article>
  )
}

function LaboratoryDashboard({
  onBack,
  onLogout,
  onPharmacy,
  onPatients,
  onAppointments,
  onMedicalRecords,
  onBilling,
  onReports,
}: {
  onBack: () => void
  onLogout?: () => void
  onPharmacy: () => void
  onPatients: () => void
  onAppointments: () => void
  onMedicalRecords: () => void
  onBilling: () => void
  onReports: () => void
}) {
  const [tests, setTests] = useState(isLocalDemoMode ? initialTests : [])
  const [activeModule, setActiveModule] = useState('Lab Tests')
  const [activeTab, setActiveTab] = useState<'Tests' | 'Results'>('Tests')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [typeFilter, setTypeFilter] = useState('All Types')
  const [urgentOnly, setUrgentOnly] = useState(false)
  const [modal, setModal] = useState<LabModal>(null)
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    laboratoryService.orders({ limit: 100 })
      .then((orders) => Promise.all(orders.map((order) => laboratoryService.order(order.id))))
      .then((orders) => {
        setTests(mapOrders(orders))
        setApiError('')
      })
      .catch((error: unknown) => setApiError(error instanceof Error ? error.message : 'Could not load laboratory orders.'))
  }, [])

  const filteredTests = useMemo(() => tests.filter((test) => {
    const matchesText = `${test.name} ${test.patient} ${test.patientId} ${test.orderedBy}`.toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'All Status' || test.status === statusFilter
    const matchesType = typeFilter === 'All Types' || test.testType === typeFilter
    const matchesUrgency = !urgentOnly || test.priority === 'Urgent'
    const matchesTab = activeTab === 'Tests' || test.status === 'Completed'
    return matchesText && matchesStatus && matchesType && matchesUrgency && matchesTab
  }), [activeTab, query, statusFilter, tests, typeFilter, urgentOnly])

  const totalTests = tests.length
  const pendingTests = tests.filter((test) => test.status === 'Pending').length
  const inProgressTests = tests.filter((test) => test.status === 'In progress').length
  const completedTests = tests.filter((test) => test.status === 'Completed').length
  const urgentTests = tests.filter((test) => test.priority === 'Urgent').length

  async function refreshOrders() {
    const orders = await laboratoryService.orders({ limit: 100 })
    const details = await Promise.all(orders.map((order) => laboratoryService.order(order.id)))
    setTests(mapOrders(details))
  }

  async function orderTest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    try {
      const patientInput = String(formData.get('patientId')).trim()
      const doctorInput = String(formData.get('orderedBy')).trim().replace(/^Dr\.\s*/i, '')
      const testName = String(formData.get('testName')).trim()
      const [patients, doctors, availableTests] = await Promise.all([
        patientService.list({ search: patientInput, limit: 100 }),
        doctorService.list({ search: doctorInput, limit: 100 }),
        laboratoryService.tests({ search: testName }),
      ])
      const patient = patients.find((row: Patient) => row.patientNumber.toLowerCase() === patientInput.toLowerCase() || String(row.id) === patientInput)
      const doctor = doctors.find((row: Doctor) => `${row.firstName} ${row.lastName}`.toLowerCase() === doctorInput.toLowerCase())
      const test = availableTests.find((row) => row.name.toLowerCase() === testName.toLowerCase())
      if (!patient) throw new Error('Patient was not found. Use the patient number or database ID.')
      if (!doctor) throw new Error('Doctor was not found in the staff directory.')
      if (!test) throw new Error('Test was not found in the laboratory catalog.')
      await laboratoryService.createOrder({
        patientId: patient.id,
        doctorId: doctor.id,
        testIds: [test.id],
        priority: formData.get('priority') === 'Urgent' ? 'urgent' : 'routine',
      })
      await refreshOrders()
      setApiError('')
      setModal(null)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not create laboratory order.')
    }
  }

  async function submitResults(event: FormEvent<HTMLFormElement>, testId: string) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const test = tests.find((row) => row.id === testId)
    if (!test?.itemId) {
      setApiError('Live laboratory order data is required before entering results.')
      return
    }
    try {
      await laboratoryService.submitResult(test.itemId, {
        resultValue: String(formData.get('result')),
        referenceRange: String(formData.get('referenceRange')),
      })
      await refreshOrders()
      setApiError('')
      setModal(null)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not save laboratory results.')
    }
  }

  async function changeOrderStatus(test: LabTest, status: ApiLabOrder['status']) {
    if (!test.orderId) {
      setApiError('Live laboratory order data is required before changing its status.')
      return
    }
    try {
      await laboratoryService.changeStatus(test.orderId, status)
      await refreshOrders()
      setApiError('')
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not update laboratory order.')
    }
  }

  function activateNavigation(label: string) {
    if (label === 'Dashboard') {
      onBack()
      return
    }
    if (label === 'Pharmacy') {
      onPharmacy()
      return
    }
    if (label === 'Patients') {
      onPatients()
      return
    }
    if (label === 'Appointments') {
      onAppointments()
      return
    }
    if (label === 'Medical Records') {
      onMedicalRecords()
      return
    }
    if (label === 'Billing') {
      onBilling()
      return
    }
    if (label === 'Reports') {
      onReports()
      return
    }
    setActiveModule(label)
  }

  const statCards = [
    { label: 'Total Tests', value: totalTests, icon: FlaskConical, color: 'text-[#2388a5]' },
    { label: 'Pending', value: pendingTests, icon: Clock3, color: 'text-[#d6a829]' },
    { label: 'In Progress', value: inProgressTests, icon: Activity, color: 'text-[#4896bd]' },
    { label: 'Completed', value: completedTests, icon: FileText, color: 'text-[#4ca77c]' },
    { label: 'Urgent', value: urgentTests, icon: UserRound, color: 'text-[#bd655e]' },
  ]

  return (
    <div className="min-h-screen bg-[#f7f9fb] font-sans text-[#313b42]">
      <header className="sticky top-0 z-30 flex h-[50px] items-center justify-between border-b border-[#e5e8eb] bg-white px-4 sm:px-6 lg:pl-[230px]">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-md bg-[#0f6fb5] text-white"><span className="text-[13px] font-bold">H+</span></span>
          <strong className="text-[13px] font-bold tracking-tight text-[#3b444a]">MediCare HMS</strong>
        </div>
        <div className="flex items-center gap-1">
          <button className="grid size-8 place-items-center rounded-md text-[#68757d] hover:bg-[#f3f5f6]" aria-label="Notifications"><Bell size={15} /></button>
          <button className="grid size-8 place-items-center rounded-md text-[#68757d] hover:bg-[#f3f5f6]" aria-label="Settings" onClick={() => setActiveModule('Settings')}><Settings size={15} /></button>
          <button className="grid size-8 place-items-center rounded-md text-[#68757d] hover:bg-red-50 hover:text-red-600" aria-label="Sign out lab technician" onClick={onLogout ?? onBack}><UserRound size={15} /></button>
        </div>
      </header>

      <aside className="fixed inset-y-[50px] left-0 z-20 hidden w-[208px] flex-col border-r border-[#e4e8eb] bg-white px-3 py-5 lg:flex">
        <div className="mb-5 rounded-lg bg-gradient-to-r from-[#1373bd] to-[#31ad78] p-3 text-white shadow-sm">
          <span className="block text-[9px] text-white/85">Welcome back,</span>
          <strong className="mt-1 block text-[11px] font-semibold">Dr. Edward Jenner</strong>
          <span className="mt-2 inline-flex rounded-full bg-white/90 px-2 py-0.5 text-[8px] font-semibold text-[#af4a54]">ADMIN</span>
        </div>
        <nav className="flex flex-col gap-0.5" aria-label="Hospital sections">
          {navigation.map(({ label, icon: Icon }) => (
            <button key={label} onClick={() => activateNavigation(label)} className={`flex h-[34px] items-center gap-2.5 rounded-md px-2.5 text-left text-[10px] transition ${activeModule === label ? 'bg-[#eaf4fb] font-semibold text-[#166da6]' : 'text-[#48545b] hover:bg-[#f3f6f7]'}`} aria-current={activeModule === label ? 'page' : undefined}>
              <Icon size={13} className="shrink-0" />{label}
            </button>
          ))}
          <p className="mb-1 mt-3 px-2 text-[8px] font-semibold uppercase tracking-wide text-[#9aa4aa]">Medical Files</p>
          {medicalFileNavigation.map((label) => (
            <button key={label} onClick={() => activateNavigation(label)} className={`flex h-[34px] items-center gap-2.5 rounded-md px-2.5 text-left text-[10px] transition ${activeModule === label ? 'bg-[#eaf4fb] font-semibold text-[#166da6]' : 'text-[#48545b] hover:bg-[#f3f6f7]'}`} aria-current={activeModule === label ? 'page' : undefined}>
              <ClipboardList size={13} className="shrink-0" />{label}
            </button>
          ))}
        </nav>
        <button onClick={onBack} className="mt-auto flex items-center gap-2 rounded-md border border-[#e3e8eb] px-2.5 py-2 text-left text-[9px] text-[#66747b] hover:bg-[#f6f8f9]"><ArrowLeft size={13} />Hospital admin dashboard</button>
      </aside>

      <nav className="flex gap-1 overflow-x-auto border-b border-[#e6eaed] bg-white px-3 py-2 lg:hidden" aria-label="Hospital sections">
        {[...navigation, ...medicalFileNavigation.map((label) => ({ label, icon: ClipboardList }))].map(({ label, icon: Icon }) => (
          <button key={label} onClick={() => activateNavigation(label)} className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] ${activeModule === label ? 'bg-[#eaf4fb] font-semibold text-[#166da6]' : 'text-[#59666d]'}`}>
            <Icon size={12} />{label}
          </button>
        ))}
      </nav>

      <main className="mx-auto max-w-[1600px] px-4 pb-8 pt-5 sm:px-6 lg:ml-[208px] lg:px-5 xl:px-7">
        {apiError && <p role="alert" className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[9px] text-rose-700">{apiError}</p>}
        {activeModule === 'Lab Tests' ? (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="m-0 text-[22px] font-bold tracking-tight text-[#313c43]">Laboratory Tests</h1>
                <p className="mb-0 mt-1 text-[11px] text-[#879198]">Manage laboratory test requests and view results</p>
              </div>
              <button onClick={() => setModal({ kind: 'order' })} className="flex items-center gap-2 rounded-md bg-[#1174c2] px-3.5 py-2.5 text-[10px] font-semibold text-white shadow-sm transition hover:bg-[#0d65aa]"><Plus size={14} />Order Test</button>
            </div>

            <div className="mb-4 flex gap-1 border-b border-[#e3e8eb]">
              {(['Tests', 'Results'] as const).map((tab) => (
                <button key={tab} onClick={() => setActiveTab(tab)} className={`border-b-2 px-3 py-2 text-[10px] font-medium transition ${activeTab === tab ? 'border-[#1677b9] text-[#176fa8]' : 'border-transparent text-[#78858c] hover:text-[#45535a]'}`} aria-pressed={activeTab === tab}>{tab}</button>
              ))}
            </div>

            <section className="mb-4 grid grid-cols-2 gap-2.5 xl:grid-cols-5" aria-label="Laboratory test summary">
              {statCards.map(({ label, value, icon: Icon, color }) => (
                <article key={label} className="flex min-h-[68px] items-center gap-3 rounded-lg border border-[#e2e7ea] bg-white px-3.5 py-3 shadow-sm">
                  <Icon size={17} className={color} />
                  <div><span className="block text-[9px] text-[#838e94]">{label}</span><strong className="mt-0.5 block text-[17px] font-bold leading-none text-[#39444a]">{value}</strong></div>
                </article>
              ))}
            </section>

            <section className="mb-4 rounded-lg border border-[#e0e5e8] bg-white p-3 shadow-sm">
              <div className="flex flex-col gap-2 md:flex-row">
                <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-[#e7ebee] bg-[#fafbfc] px-2.5 text-[#8b969c] focus-within:border-[#78add0]">
                  <span className="sr-only">Search tests and patients</span><Search size={14} />
                  <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent text-[10px] text-[#37434a] outline-none placeholder:text-[#9aa4aa]" placeholder="Search tests, patients..." />
                </label>
                <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-9 rounded-md border border-[#e7ebee] bg-[#fafbfc] px-2 text-[10px] text-[#59666d] outline-none focus:border-[#78add0]">
                  {['All Status', 'Pending', 'In progress', 'Completed'].map((option) => <option key={option}>{option}</option>)}
                </select>
                <select aria-label="Filter by test type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="h-9 rounded-md border border-[#e7ebee] bg-[#fafbfc] px-2 text-[10px] text-[#59666d] outline-none focus:border-[#78add0]">
                  {['All Types', ...Array.from(new Set(tests.map((test) => test.testType)))].map((option) => <option key={option}>{option}</option>)}
                </select>
                <label className="flex h-9 items-center gap-2 rounded-md border border-[#e7ebee] bg-[#fafbfc] px-2.5 text-[10px] text-[#59666d]">
                  <input type="checkbox" checked={urgentOnly} onChange={(event) => setUrgentOnly(event.target.checked)} className="size-3.5 accent-[#1677b9]" />
                  <AlertTriangle size={13} />Urgent only
                </label>
              </div>
            </section>

            <section className="rounded-lg border border-[#e0e5e8] bg-white p-3 shadow-sm sm:p-4" aria-labelledby="test-list-title">
              <h2 id="test-list-title" className="mb-3 mt-0 flex items-center gap-2 text-[14px] font-semibold text-[#364148]">
                <FlaskConical size={15} className="text-[#2983aa]" />
                {activeTab === 'Tests' ? `Laboratory Tests (${filteredTests.length})` : `Laboratory Results (${filteredTests.length})`}
              </h2>
              <div className="space-y-2.5">
                {filteredTests.map((test) => (
                  activeTab === 'Tests'
                    ? <TestCard
                        key={test.id}
                        test={test}
                        onDetails={() => setModal({ kind: 'details', test })}
                        onResults={() => setModal({ kind: 'result', test })}
                        onCollect={() => void changeOrderStatus(test, 'collected')}
                        onDelete={() => void changeOrderStatus(test, 'cancelled')}
                      />
                    : <article key={test.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e4e8eb] bg-white p-3.5 sm:p-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2"><h3 className="m-0 text-[12px] font-semibold text-[#303a40]">{test.name}</h3><span className="rounded-full bg-[#e6f4eb] px-2 py-1 text-[8px] font-semibold text-[#18814f]">Result available</span></div>
                          <p className="mb-0 mt-1 text-[10px] text-[#78848b]">{test.patient} · {test.patientId} · {test.sampleDate}</p>
                          <p className="mb-0 mt-2 text-[10px] text-[#52635a]"><strong className="text-[#315843]">Result:</strong> {test.result || 'Completed; no result details recorded.'}</p>
                          {test.referenceRange && <p className="mb-0 mt-1 text-[9px] text-[#87948e]">Reference: {test.referenceRange}</p>}
                        </div>
                        <button onClick={() => setModal({ kind: 'details', test })} className="flex items-center gap-1.5 rounded-md border border-[#e5e9ec] px-2.5 py-2 text-[9px] font-medium text-[#46545b] hover:bg-[#f5f7f8]"><Eye size={12} />View result</button>
                      </article>
                ))}
                {filteredTests.length === 0 && <div className="rounded-lg border border-dashed border-[#dfe5e8] px-4 py-10 text-center text-[11px] text-[#879198]">No tests match your current filters.</div>}
              </div>
            </section>
          </>
        ) : (
          <section className="rounded-lg border border-[#e0e5e8] bg-white p-5 shadow-sm sm:p-7">
            <span className="grid size-10 place-items-center rounded-lg bg-[#eaf4fb] text-[#1677b9]"><Microscope size={19} /></span>
            <h1 className="mb-0 mt-4 text-xl font-bold text-[#313c43]">{activeModule}</h1>
            <p className="mb-0 mt-2 max-w-xl text-xs leading-relaxed text-[#7b878e]">{moduleDescriptions[activeModule] ?? 'Hospital workspace and operational tools.'}</p>
            <div className="mt-5 rounded-md bg-[#f5f8fa] p-4 text-[10px] leading-relaxed text-[#6f7c83]">
              <strong className="text-[#3f4c53]">Module navigation</strong>
              <p className="mb-0 mt-1">This section is available in the hospital navigation. The current workspace is focused on laboratory test requests and results.</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => setActiveModule('Lab Tests')} className="rounded-md bg-[#1174c2] px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#0d65aa]">Open Lab Tests</button>
              {activeModule !== 'Dashboard' && <button onClick={onBack} className="rounded-md border border-[#e2e7ea] px-3 py-2 text-[10px] font-medium text-[#59666d] hover:bg-[#f5f7f8]">Hospital Admin Dashboard</button>}
            </div>
          </section>
        )}
      </main>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#16252d]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setModal(null) }}>
          {modal.kind === 'order' && (
            <form onSubmit={orderTest} className="w-full max-w-lg rounded-xl border border-[#e1e7ea] bg-white p-5 shadow-2xl sm:p-6">
              <div className="mb-4 flex items-start justify-between">
                <div><h2 className="m-0 text-base font-bold text-[#303c43]">Order laboratory test</h2><p className="mb-0 mt-1 text-[10px] text-[#879198]">Create a new test request for a patient.</p></div>
                <button type="button" onClick={() => setModal(null)} className="grid size-8 place-items-center rounded-md text-[#758188] hover:bg-[#f2f5f6]" aria-label="Close dialog"><X size={16} /></button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="col-span-2 grid gap-1 text-[9px] font-medium text-[#65727a]">Test name<input required name="testName" className="h-9 rounded-md border border-[#e0e6e9] px-3 text-[11px] text-[#364148] outline-none focus:border-[#70a9cc]" placeholder="e.g. Complete Blood Count" /></label>
                <label className="grid gap-1 text-[9px] font-medium text-[#65727a]">Patient name<input required name="patient" className="h-9 rounded-md border border-[#e0e6e9] px-3 text-[11px] text-[#364148] outline-none focus:border-[#70a9cc]" placeholder="Patient name" /></label>
                <label className="grid gap-1 text-[9px] font-medium text-[#65727a]">Patient ID<input required name="patientId" className="h-9 rounded-md border border-[#e0e6e9] px-3 text-[11px] text-[#364148] outline-none focus:border-[#70a9cc]" placeholder="P-000-XX" /></label>
                <label className="grid gap-1 text-[9px] font-medium text-[#65727a]">Test type<select name="testType" className="h-9 rounded-md border border-[#e0e6e9] bg-white px-2 text-[10px] text-[#364148] outline-none focus:border-[#70a9cc]">{['Hematology', 'Chemistry', 'Imaging', 'Radiology', 'Endocrinology', 'Microbiology'].map((type) => <option key={type}>{type}</option>)}</select></label>
                <label className="grid gap-1 text-[9px] font-medium text-[#65727a]">Sample date<input required name="sampleDate" type="date" className="h-9 rounded-md border border-[#e0e6e9] px-2 text-[10px] text-[#364148] outline-none focus:border-[#70a9cc]" /></label>
                <label className="grid gap-1 text-[9px] font-medium text-[#65727a]">Ordered by<input required name="orderedBy" defaultValue="Dr. Edward Jenner" className="h-9 rounded-md border border-[#e0e6e9] px-3 text-[11px] text-[#364148] outline-none focus:border-[#70a9cc]" /></label>
                <label className="grid gap-1 text-[9px] font-medium text-[#65727a]">Priority<select name="priority" className="h-9 rounded-md border border-[#e0e6e9] bg-white px-2 text-[10px] text-[#364148] outline-none focus:border-[#70a9cc]"><option>Routine</option><option>Urgent</option></select></label>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setModal(null)} className="rounded-md border border-[#e0e6e9] px-3.5 py-2 text-[10px] text-[#68757d] hover:bg-[#f6f8f9]">Cancel</button>
                <button type="submit" className="flex items-center gap-1.5 rounded-md bg-[#1174c2] px-3.5 py-2 text-[10px] font-semibold text-white hover:bg-[#0d65aa]"><Plus size={13} />Order Test</button>
              </div>
            </form>
          )}
          {modal.kind === 'result' && (
            <form onSubmit={(event) => submitResults(event, modal.test.id)} className="w-full max-w-lg rounded-xl border border-[#e1e7ea] bg-white p-5 shadow-2xl sm:p-6">
              <div className="mb-4 flex items-start justify-between">
                <div><span className="text-[9px] font-semibold uppercase tracking-wide text-[#1677b9]">Enter results</span><h2 className="mb-0 mt-1 text-base font-bold text-[#303c43]">{modal.test.name}</h2><p className="mb-0 mt-1 text-[10px] text-[#879198]">{modal.test.patient} · {modal.test.patientId}</p></div>
                <button type="button" onClick={() => setModal(null)} className="grid size-8 place-items-center rounded-md text-[#758188] hover:bg-[#f2f5f6]" aria-label="Close dialog"><X size={16} /></button>
              </div>
              <label className="grid gap-1.5 text-[9px] font-medium text-[#65727a]">Result / findings<textarea required name="result" rows={4} className="resize-y rounded-md border border-[#e0e6e9] p-3 text-[11px] text-[#364148] outline-none focus:border-[#70a9cc]" placeholder="Enter laboratory findings..." /></label>
              <label className="mt-3 grid gap-1.5 text-[9px] font-medium text-[#65727a]">Reference range or notes<input name="referenceRange" className="h-9 rounded-md border border-[#e0e6e9] px-3 text-[11px] text-[#364148] outline-none focus:border-[#70a9cc]" placeholder="Optional" /></label>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setModal(null)} className="rounded-md border border-[#e0e6e9] px-3.5 py-2 text-[10px] text-[#68757d] hover:bg-[#f6f8f9]">Cancel</button>
                <button type="submit" className="flex items-center gap-1.5 rounded-md bg-[#168653] px-3.5 py-2 text-[10px] font-semibold text-white hover:bg-[#117247]"><Check size={13} />Save Results</button>
              </div>
            </form>
          )}
          {modal.kind === 'details' && (
            <section className="w-full max-w-md rounded-xl border border-[#e1e7ea] bg-white p-5 shadow-2xl sm:p-6">
              <div className="flex items-start justify-between">
                <div><span className="text-[9px] font-semibold uppercase tracking-wide text-[#1677b9]">Test request · {modal.test.id}</span><h2 className="mb-0 mt-1 text-base font-bold text-[#303c43]">{modal.test.name}</h2></div>
                <button onClick={() => setModal(null)} className="grid size-8 place-items-center rounded-md text-[#758188] hover:bg-[#f2f5f6]" aria-label="Close details"><X size={16} /></button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[10px]">
                <p className="m-0"><span className="block text-[#909ba1]">Patient</span><strong className="mt-0.5 block text-[#455159]">{modal.test.patient}</strong></p>
                <p className="m-0"><span className="block text-[#909ba1]">Patient ID</span><strong className="mt-0.5 block text-[#455159]">{modal.test.patientId}</strong></p>
                <p className="m-0"><span className="block text-[#909ba1]">Test type</span><strong className="mt-0.5 block text-[#455159]">{modal.test.testType}</strong></p>
                <p className="m-0"><span className="block text-[#909ba1]">Priority</span><strong className="mt-0.5 block text-[#455159]">{modal.test.priority}</strong></p>
                <p className="m-0"><span className="block text-[#909ba1]">Ordered by</span><strong className="mt-0.5 block text-[#455159]">{modal.test.orderedBy}</strong></p>
                <p className="m-0"><span className="block text-[#909ba1]">Status</span><strong className="mt-0.5 block text-[#455159]">{modal.test.status}</strong></p>
              </div>
              {modal.test.result && <div className="mt-4 rounded-md bg-[#f3f8f5] p-3 text-[10px] leading-relaxed text-[#52645a]"><strong className="text-[#315843]">Result:</strong> {modal.test.result}{modal.test.referenceRange && <span className="mt-1 block text-[9px] text-[#7f8d85]">Reference: {modal.test.referenceRange}</span>}</div>}
            </section>
          )}
        </div>
      )}
    </div>
  )
}

export default LaboratoryDashboard
