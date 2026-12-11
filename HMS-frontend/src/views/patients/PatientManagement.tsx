import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import type { Patient as ApiPatient } from '../../models/patient'
import { patientService } from '../../services/patientService'
import { isLocalDemoMode } from '../../services/api'
import {
  ArrowLeft,
  ArrowRightLeft,
  BadgeCheck,
  Bed,
  Bell,
  Building2,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Droplet,
  FileText,
  FlaskConical,
  HeartPulse,
  Home,
  Menu,
  Pill,
  Search,
  Settings,
  Stethoscope,
  UserCog,
  UserPlus,
  Users,
} from 'lucide-react'

type PatientRecord = {
  id: string
  recordId?: number
  title: string
  firstName: string
  middleName: string
  surname: string
  gender: string
  dateOfBirth: string
  bloodGroup: string
  contact: string
  email: string
  alternateNumber: string
  emergencyNumber: string
  familyName: string
  nationality: string
  state: string
  city: string
  area: string
  address: string
  pinCode: string
  idProof: string
  idProofNumber: string
  paymentType: string
  registrationAmount: number
  discount: number
  referralCategory: string
  remarks: string
  registeredAt: string
  history: string[]
}

type PatientSection =
  | 'New Patient Registration'
  | 'Search Registered Patients'
  | 'Wallet Registration'
  | 'UMR Transaction List'
  | 'Old Patients'
  | 'Patient Case Sheet'
  | 'Loyalty Card'
  | 'Loyalty Cards'
  | 'Loyalty Verification'
  | 'Pre-Registration Queue'
  | 'Loyalty Card Renewal'

const initialPatients: PatientRecord[] = [
  {
    id: 'UMR-250184',
    title: 'Ms.',
    firstName: 'Sophia',
    middleName: '',
    surname: 'Rodriguez',
    gender: 'Female',
    dateOfBirth: '1992-04-18',
    bloodGroup: 'O+',
    contact: '555 014 2281',
    email: 'sophia.rodriguez@example.com',
    alternateNumber: '',
    emergencyNumber: '555 014 2200',
    familyName: 'Alex Rodriguez',
    nationality: 'American',
    state: 'California',
    city: 'San Diego',
    area: 'Hillcrest',
    address: '1285 Cedar Street',
    pinCode: '92103',
    idProof: 'Driver license',
    idProofNumber: 'CA-290184',
    paymentType: 'Card',
    registrationAmount: 10,
    discount: 0,
    referralCategory: 'Walk-in',
    remarks: '',
    registeredAt: '2025-03-12',
    history: ['Registered as a new patient', 'Annual wellness visit', 'CBC and metabolic panel ordered'],
  },
  {
    id: 'UMR-250183',
    title: 'Mr.',
    firstName: 'James',
    middleName: 'Alan',
    surname: 'Wilson',
    gender: 'Male',
    dateOfBirth: '1978-11-02',
    bloodGroup: 'A+',
    contact: '555 018 4092',
    email: 'james.wilson@example.com',
    alternateNumber: '555 018 4020',
    emergencyNumber: '555 018 4000',
    familyName: 'Morgan Wilson',
    nationality: 'American',
    state: 'California',
    city: 'San Diego',
    area: 'North Park',
    address: '47 Juniper Avenue',
    pinCode: '92104',
    idProof: 'Passport',
    idProofNumber: 'P-4839201',
    paymentType: 'Cash',
    registrationAmount: 10,
    discount: 0,
    referralCategory: 'Referral',
    remarks: '',
    registeredAt: '2023-08-19',
    history: ['Registered as a new patient', 'Blood pressure follow-up', 'Prescription renewed'],
  },
  {
    id: 'UMR-250182',
    title: 'Mrs.',
    firstName: 'Emily',
    middleName: '',
    surname: 'Chen',
    gender: 'Female',
    dateOfBirth: '1987-07-26',
    bloodGroup: 'B+',
    contact: '555 019 1183',
    email: 'emily.chen@example.com',
    alternateNumber: '',
    emergencyNumber: '555 019 1100',
    familyName: 'David Chen',
    nationality: 'American',
    state: 'California',
    city: 'San Diego',
    area: 'La Jolla',
    address: '805 Coast Boulevard',
    pinCode: '92037',
    idProof: 'State ID',
    idProofNumber: 'SD-201184',
    paymentType: 'Insurance',
    registrationAmount: 10,
    discount: 0,
    referralCategory: 'Online',
    remarks: '',
    registeredAt: '2022-10-04',
    history: ['Registered as a new patient', 'Imaging referral', 'Orthopedic consultation'],
  },
]

const globalModules = [
  { label: 'Dashboard', icon: Home },
  { label: 'Patients', icon: Users },
  { label: 'Doctors', icon: Stethoscope },
  { label: 'Appointments', icon: CalendarDays },
  { label: 'Medical Records', icon: ClipboardList },
  { label: 'Pharmacy', icon: Pill },
  { label: 'Blood Bank', icon: Droplet },
  { label: 'Beds', icon: Bed },
  { label: 'Lab Tests', icon: FlaskConical },
  { label: 'Reports', icon: FileText },
  { label: 'Billing', icon: CreditCard },
  { label: 'Discharged Patients', icon: ClipboardList },
  { label: 'Patient Transfers', icon: ArrowRightLeft },
  { label: 'User Management', icon: UserCog },
]

const registrationItems: PatientSection[] = [
  'New Patient Registration',
  'Search Registered Patients',
  'Wallet Registration',
  'UMR Transaction List',
  'Old Patients',
  'Patient Case Sheet',
  'Loyalty Card',
  'Loyalty Cards',
  'Loyalty Verification',
  'Pre-Registration Queue',
  'Loyalty Card Renewal',
]

const defaultPatientForm = {
  title: '',
  firstName: '',
  middleName: '',
  surname: '',
  gender: 'Male',
  dateOfBirth: '',
  bloodGroup: '',
  contact: '',
  email: '',
  alternateNumber: '',
  emergencyNumber: '',
  familyName: '',
  nationality: 'American',
  state: '',
  city: '',
  area: '',
  address: '',
  pinCode: '',
  idProof: '',
  idProofNumber: '',
  paymentType: '',
  registrationAmount: 10,
  discount: 0,
  referralCategory: 'Walk-in',
  remarks: '',
}

function Field({
  label,
  required = false,
  className = '',
  children,
}: {
  label: string
  required?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <label className={`grid min-w-0 content-start gap-1 ${className}`}>
      <span className="text-[10px] font-medium text-[#313b42]">
        {label}{required && <span className="ml-0.5 text-[#d65d68]">*</span>}
      </span>
      {children}
    </label>
  )
}

const inputClass = 'h-[34px] min-w-0 rounded-sm border border-[#cfd3d6] bg-white px-2.5 text-[11px] text-[#3d474d] outline-none placeholder:text-[#9aa1a5] focus:border-[#4c9eaf] focus:ring-2 focus:ring-[#4c9eaf]/10'
const selectClass = `${inputClass} pr-7`

function calculateAge(dateOfBirth: string) {
  if (!dateOfBirth) return ''
  const birth = new Date(`${dateOfBirth}T00:00:00`)
  if (Number.isNaN(birth.getTime())) return ''
  const today = new Date()
  let years = today.getFullYear() - birth.getFullYear()
  let months = today.getMonth() - birth.getMonth()
  let days = today.getDate() - birth.getDate()
  if (days < 0) {
    months -= 1
    days += new Date(today.getFullYear(), today.getMonth(), 0).getDate()
  }
  if (months < 0) {
    years -= 1
    months += 12
  }
  return `${years}y ${months}m ${days}d`
}

function PatientManagement({
  onBack,
  onPharmacy,
  onLaboratory,
  onAppointments,
  onMedicalRecords,
  onBilling,
  onReports,
}: {
  onBack: () => void
  onPharmacy: () => void
  onLaboratory: () => void
  onAppointments: () => void
  onMedicalRecords: () => void
  onBilling: () => void
  onReports: () => void
}) {
  const [patients, setPatients] = useState(isLocalDemoMode ? initialPatients : [])
  const [activeGlobal, setActiveGlobal] = useState('Patients')
  const [activeSection, setActiveSection] = useState<PatientSection>('New Patient Registration')
  const [registrationOpen, setRegistrationOpen] = useState(true)
  const [moduleSearch, setModuleSearch] = useState('')
  const [patientSearch, setPatientSearch] = useState('')
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatients[0].id)
  const [form, setForm] = useState(defaultPatientForm)
  const [formNotice, setFormNotice] = useState('')
  const [patientHistory, setPatientHistory] = useState<Record<string, string[]>>({})

  function toPatient(patient: ApiPatient): PatientRecord {
    return {
      id: patient.patientNumber,
      recordId: patient.id,
      title: patient.title ?? '',
      firstName: patient.firstName,
      middleName: patient.middleName ?? '',
      surname: patient.lastName,
      gender: patient.gender.replaceAll('_', ' '),
      dateOfBirth: patient.dateOfBirth ?? '',
      bloodGroup: patient.bloodType ?? '',
      contact: patient.phone,
      email: patient.email ?? '',
      alternateNumber: patient.alternatePhone ?? '',
      emergencyNumber: patient.emergencyContactPhone ?? '',
      familyName: patient.emergencyContactName ?? '',
      nationality: patient.nationality ?? '',
      state: patient.state ?? '',
      city: patient.city ?? '',
      area: patient.area ?? '',
      address: patient.address ?? '',
      pinCode: patient.postalCode ?? '',
      idProof: '',
      idProofNumber: '',
      paymentType: '',
      registrationAmount: 0,
      discount: 0,
      referralCategory: '',
      remarks: '',
      registeredAt: patient.registeredAt.slice(0, 10),
      history: [`Registered on ${patient.registeredAt.slice(0, 10)}`],
    }
  }

  useEffect(() => {
    patientService.list({ limit: 100 })
      .then((rows) => {
        const mapped = rows.map(toPatient)
        setPatients(mapped)
        if (mapped[0]) setSelectedPatientId(mapped[0].id)
        setFormNotice('')
      })
      .catch((error: unknown) => {
        setFormNotice(error instanceof Error ? error.message : 'Could not load patient records.')
      })
  }, [])

  useEffect(() => {
    const patient = patients.find((item) => item.id === selectedPatientId)
    if (!patient?.recordId) return
    patientService.history(patient.recordId)
      .then((history) => {
        const entries = [
          ...history.medicalRecords.map((record) => `Diagnosis: ${String(record.diagnosis ?? 'Clinical note')}`),
          ...history.prescriptions.map((record) => `Prescription ${String(record.prescriptionNumber ?? '')} · ${String(record.status ?? '')}`),
          ...history.labOrders.map((record) => `Laboratory order ${String(record.orderNumber ?? '')} · ${String(record.status ?? '')}`),
          ...history.appointments.map((record) => `Appointment ${String(record.appointmentNumber ?? '')} · ${String(record.status ?? '')}`),
        ]
        setPatientHistory((current) => ({ ...current, [patient.id]: entries.length ? entries : patient.history }))
      })
      .catch((error: unknown) => {
        setFormNotice(error instanceof Error ? error.message : 'Could not load patient history.')
      })
  }, [patients, selectedPatientId])

  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId) ?? patients[0]
  const filteredPatients = useMemo(() => patients.filter((patient) => {
    const fullName = `${patient.firstName} ${patient.middleName} ${patient.surname}`.toLowerCase()
    return `${fullName} ${patient.id} ${patient.contact} ${patient.email}`.toLowerCase().includes(patientSearch.toLowerCase())
  }), [patients, patientSearch])
  const visibleGlobalModules = globalModules.filter((module) => module.label.toLowerCase().includes(moduleSearch.toLowerCase()))
  const totalAmount = Math.max(0, form.registrationAmount * (1 - form.discount / 100)).toFixed(2)

  function navigateGlobal(label: string) {
    setActiveGlobal(label)
    if (label === 'Dashboard') onBack()
    if (label === 'Pharmacy') onPharmacy()
    if (label === 'Lab Tests') onLaboratory()
    if (label === 'Appointments') onAppointments()
    if (label === 'Medical Records') onMedicalRecords()
    if (label === 'Billing') onBilling()
    if (label === 'Reports') onReports()
    if (label === 'Patients') setActiveSection('New Patient Registration')
  }

  function updateForm(name: keyof typeof defaultPatientForm, value: string) {
    setForm((current) => ({
      ...current,
      [name]: name === 'registrationAmount' || name === 'discount' ? Number(value) : value,
    }))
  }

  async function registerPatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fullName = `${form.firstName.trim()} ${form.surname.trim()}`
    try {
      const saved = await patientService.create({
        title: form.title || null,
        firstName: form.firstName.trim(),
        middleName: form.middleName || null,
        lastName: form.surname.trim(),
        gender: form.gender.toLowerCase().replaceAll(' ', '_') as ApiPatient['gender'],
        dateOfBirth: form.dateOfBirth || null,
        bloodType: form.bloodGroup || null,
        phone: form.contact.trim(),
        email: form.email || null,
        alternatePhone: form.alternateNumber || null,
        emergencyContactName: form.familyName || null,
        emergencyContactPhone: form.emergencyNumber || null,
        nationality: form.nationality || null,
        state: form.state || null,
        city: form.city || null,
        area: form.area || null,
        address: form.address || null,
        postalCode: form.pinCode || null,
        idProof: form.idProof || null,
        idProofNumber: form.idProofNumber || null,
        paymentType: form.paymentType || null,
        registrationAmount: form.registrationAmount,
        discount: form.discount,
        referralCategory: form.referralCategory || null,
        remarks: form.remarks || null,
      })
      const newPatient = toPatient(saved)
      setPatients((current) => [newPatient, ...current])
      setSelectedPatientId(newPatient.id)
      setActiveSection('Patient Case Sheet')
      setForm(defaultPatientForm)
      setFormNotice(`${fullName} registered successfully.`)
    } catch (error) {
      setFormNotice(error instanceof Error ? error.message : 'Could not register patient.')
    }
  }

  const pageTitle = activeGlobal === 'Patients' ? activeSection : activeGlobal

  return (
    <div className="min-h-screen bg-[#f3f5f8] font-sans text-[#303b42]">
      <header className="fixed inset-x-0 top-0 z-30 flex h-[54px] items-center border-b border-[#e1e4e8] bg-white">
        <div className="hidden h-full w-[238px] shrink-0 items-center justify-between bg-[#3e4f6b] px-3 text-white lg:flex">
          <strong className="text-[16px] tracking-tight">TechPro HIMS</strong>
          <span className="text-lg text-white/80">◉</span>
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={onBack} className="grid size-8 shrink-0 place-items-center rounded-md text-[#64727b] hover:bg-[#f1f3f5]" aria-label="Return to dashboard"><ArrowLeft size={16} /></button>
            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-[#126caf] text-white lg:hidden"><span className="text-[11px] font-bold">H+</span></span>
            <strong className="truncate text-[12px] font-semibold text-[#465159]">{pageTitle}</strong>
          </div>
          <div className="hidden items-center gap-2 text-[10px] sm:flex">
            <span className="font-semibold text-[#258f82]">Cost Center:</span>
            <select className="h-8 min-w-[170px] border border-[#d5d9dc] bg-white px-2 text-[10px] text-[#424b51] outline-none"><option>TEST BRANCH (66)</option><option>MAIN BRANCH</option></select>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button className="grid size-8 place-items-center rounded-md text-[#65727a] hover:bg-[#f2f4f6]" aria-label="Notifications"><Bell size={15} /></button>
            <button className="hidden size-8 place-items-center rounded-md text-[#65727a] hover:bg-[#f2f4f6] sm:grid" aria-label="Settings" onClick={() => navigateGlobal('User Management')}><Settings size={15} /></button>
            <span className="ml-1 grid size-8 place-items-center rounded-full bg-gradient-to-br from-[#4fc49c] to-[#168765] text-[10px] font-bold text-white">AK</span>
            <span className="hidden text-[10px] font-semibold text-[#4c565d] md:block">ATMAKURI</span>
            <ChevronDown size={12} className="hidden text-[#7b858b] md:block" />
          </div>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-[54px] z-20 hidden w-[238px] flex-col overflow-y-auto bg-[#3e4f6b] px-3 py-3 text-white lg:flex">
        <label className="mb-3 flex h-[34px] items-center gap-2 rounded-full bg-white px-3 text-[#89939b]">
          <span className="sr-only">Search modules</span><Search size={14} />
          <input value={moduleSearch} onChange={(event) => setModuleSearch(event.target.value)} className="min-w-0 flex-1 bg-transparent text-[10px] text-[#404b54] outline-none placeholder:text-[#919ba1]" placeholder="Search Module (Ctrl + s)" />
        </label>
        <span className="mb-2 px-2 text-[10px] text-white/50">Main</span>
        <nav className="flex flex-col gap-0.5" aria-label="Hospital modules">
          {visibleGlobalModules.map(({ label, icon: Icon }) => (
            <button key={label} onClick={() => navigateGlobal(label)} className={`flex min-h-[34px] items-center gap-2.5 rounded-md px-2.5 text-left text-[10px] transition ${activeGlobal === label ? 'bg-[#34455f] font-semibold text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'}`} aria-current={activeGlobal === label ? 'page' : undefined}>
              <Icon size={13} className="shrink-0" />{label}
            </button>
          ))}
          <button onClick={() => setRegistrationOpen(!registrationOpen)} className="mt-1 flex min-h-[34px] items-center gap-2.5 rounded-md px-2.5 text-left text-[10px] font-semibold text-white/85 hover:bg-white/10">
            <UserPlus size={13} />Registration<ChevronDown size={13} className={`ml-auto transition ${registrationOpen ? 'rotate-180' : ''}`} />
          </button>
          {registrationOpen && registrationItems.map((item) => (
            <button key={item} onClick={() => { setActiveGlobal('Patients'); setActiveSection(item) }} className={`flex min-h-[34px] items-center gap-2 rounded-md pl-5 pr-2 text-left text-[9px] transition ${activeGlobal === 'Patients' && activeSection === item ? 'font-semibold text-[#ff9389]' : 'text-white/65 hover:bg-white/10 hover:text-white'}`}>
              <span className="text-[13px] leading-none">›</span>{item}
            </button>
          ))}
          <p className="mb-1 mt-4 px-2 text-[9px] uppercase tracking-wide text-white/50">Doctor Module</p>
          <button onClick={() => navigateGlobal('Doctors')} className={`flex min-h-[34px] items-center gap-2.5 rounded-md px-2.5 text-left text-[10px] transition ${activeGlobal === 'Doctors' ? 'bg-[#34455f] font-semibold text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'}`}>
            <Stethoscope size={13} />Doctor Module<ChevronDown size={13} className="ml-auto -rotate-90" />
          </button>
        </nav>
        <button onClick={onBack} className="mt-5 flex items-center gap-2 rounded-md border border-white/15 px-2.5 py-2 text-left text-[9px] text-white/75 hover:bg-white/10"><ArrowLeft size={12} />Hospital Admin</button>
      </aside>

      <div className="fixed inset-x-0 top-[54px] z-20 flex gap-1 overflow-x-auto border-b border-[#dfe4e8] bg-[#3e4f6b] px-2 py-1.5 text-white lg:hidden">
        {globalModules.filter((module) => ['Dashboard', 'Patients', 'Appointments', 'Medical Records', 'Pharmacy', 'Lab Tests', 'Billing', 'Reports'].includes(module.label)).map(({ label, icon: Icon }) => (
          <button key={label} onClick={() => navigateGlobal(label)} className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] ${activeGlobal === label ? 'bg-white/20 font-semibold' : 'text-white/75'}`}><Icon size={12} />{label}</button>
        ))}
        <button onClick={() => setRegistrationOpen(!registrationOpen)} className="flex shrink-0 items-center gap-1 rounded-md px-2.5 py-2 text-[9px] text-white/75"><Menu size={12} />Registration</button>
      </div>

      <main className="min-h-screen px-4 pb-8 pt-[126px] sm:px-6 lg:ml-[238px] lg:px-6 lg:pt-[72px]">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="m-0 text-[19px] font-bold tracking-tight text-[#303b42]">{pageTitle}</h1>
            <p className="mb-0 mt-1 text-[10px] text-[#858f95]">{activeGlobal === 'Patients' ? 'Register, search and manage patient information.' : 'Hospital operations and patient services.'}</p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex h-8 items-center gap-2 rounded-md border border-[#e1e5e8] bg-white px-2.5 text-[#8a949a]">
              <span className="sr-only">Quick search patients</span><Search size={13} />
              <input value={patientSearch} onChange={(event) => setPatientSearch(event.target.value)} className="w-32 bg-transparent text-[9px] text-[#3d474d] outline-none placeholder:text-[#9aa2a7] sm:w-44" placeholder="Search patients..." />
            </label>
            <button onClick={() => { setActiveGlobal('Patients'); setActiveSection('Search Registered Patients') }} className="hidden rounded-md bg-[#126caf] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#0f5e98] sm:block">Search Patients</button>
          </div>
        </div>

        {activeGlobal !== 'Patients' ? (
          <section className="rounded-lg border border-[#e0e5e8] bg-white p-5 shadow-sm sm:p-7">
            <span className="grid size-10 place-items-center rounded-lg bg-[#edf4fb] text-[#2679b4]"><Building2 size={18} /></span>
            <h2 className="mb-0 mt-4 text-base font-bold text-[#344148]">{activeGlobal}</h2>
            <p className="mb-0 mt-2 max-w-xl text-[11px] leading-relaxed text-[#7b878e]">
              {activeGlobal === 'Doctors' ? 'Manage doctor profiles and clinical availability.' : `${activeGlobal} workspace for hospital operations.`}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => navigateGlobal('Patients')} className="rounded-md bg-[#126caf] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#0f5e98]">Open Patient Management</button>
              <button onClick={onBack} className="rounded-md border border-[#e1e5e8] px-3 py-2 text-[9px] text-[#68757d] hover:bg-[#f4f6f7]">Hospital Dashboard</button>
            </div>
          </section>
        ) : (
          <>
            {activeSection === 'New Patient Registration' && (
              <form onSubmit={registerPatient} className="rounded-lg border border-[#e1e5e8] bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex items-center justify-between">
                  <label className="flex items-center gap-2 text-[9px] text-[#59656c]"><input type="checkbox" defaultChecked className="size-3.5 accent-[#8d4a9e]" />Show this Screen</label>
                  <span className="text-[9px] text-[#8c969c]">Fields marked <span className="text-[#d65d68]">*</span> are required</span>
                </div>
                <div className="grid grid-cols-1 gap-x-5 gap-y-3 md:grid-cols-2 xl:grid-cols-4">
                  <Field label="Select Category" required><select required className={selectClass} defaultValue="General"><option>General</option><option>Emergency</option><option>Corporate</option><option>Senior Citizen</option><option>Insurance</option></select></Field>
                  <Field label="Patient Type" required><select required className={selectClass} defaultValue="GENERAL"><option>GENERAL</option><option>PRIVATE</option><option>EMERGENCY</option><option>INSURANCE</option></select></Field>
                </div>
                <div className="my-4 flex items-center gap-3 text-[10px] font-semibold text-[#398f8a]"><span className="h-px flex-1 border-t border-dotted border-[#c7d0d5]" />Patient Details<span className="h-px flex-1 border-t border-dotted border-[#c7d0d5]" /></div>
                <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Field label="Title" required><select required value={form.title} onChange={(event) => updateForm('title', event.target.value)} className={selectClass}><option value="">Select Title</option><option>Mr.</option><option>Ms.</option><option>Mrs.</option><option>Dr.</option><option>Master</option></select></Field>
                  <Field label="First Name" required><input required value={form.firstName} onChange={(event) => updateForm('firstName', event.target.value)} className={inputClass} placeholder="Enter First Name" /></Field>
                  <Field label="Middle Name"><input value={form.middleName} onChange={(event) => updateForm('middleName', event.target.value)} className={inputClass} placeholder="Enter Middle Name" /></Field>
                  <Field label="Surname" required><input required value={form.surname} onChange={(event) => updateForm('surname', event.target.value)} className={inputClass} placeholder="Enter Surname" /></Field>
                  <Field label="Gender" required><select required value={form.gender} onChange={(event) => updateForm('gender', event.target.value)} className={selectClass}><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option></select></Field>
                  <Field label="Date of Birth" required><input required type="date" max={new Date().toISOString().slice(0, 10)} value={form.dateOfBirth} onChange={(event) => updateForm('dateOfBirth', event.target.value)} className={inputClass} /></Field>
                  <Field label="Age (Years - Months - Days)"><input readOnly value={calculateAge(form.dateOfBirth)} className={`${inputClass} bg-[#f5f6f7]`} placeholder="Age calculated from DOB" /></Field>
                  <Field label="Blood Group"><select value={form.bloodGroup} onChange={(event) => updateForm('bloodGroup', event.target.value)} className={selectClass}><option value="">Select Blood Group</option>{['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => <option key={group}>{group}</option>)}</select></Field>
                  <Field label="Contact Number" required><input required type="tel" value={form.contact} onChange={(event) => updateForm('contact', event.target.value)} className={inputClass} placeholder="Enter Mobile Number" /></Field>
                  <Field label="Email"><input type="email" value={form.email} onChange={(event) => updateForm('email', event.target.value)} className={inputClass} placeholder="Enter Email ID" /></Field>
                  <Field label="Alternate Number"><input type="tel" value={form.alternateNumber} onChange={(event) => updateForm('alternateNumber', event.target.value)} className={inputClass} placeholder="Enter Mobile Number" /></Field>
                  <Field label="Emergency Number"><input type="tel" value={form.emergencyNumber} onChange={(event) => updateForm('emergencyNumber', event.target.value)} className={inputClass} placeholder="Enter Mobile Number" /></Field>
                  <Field label="Father / Spouse Details"><input value={form.familyName} onChange={(event) => updateForm('familyName', event.target.value)} className={inputClass} placeholder="Enter Father/Spouse Name" /></Field>
                </div>
                <div className="my-4 flex items-center gap-3 text-[10px] font-semibold text-[#398f8a]"><span className="h-px flex-1 border-t border-dotted border-[#c7d0d5]" />Address Details<span className="h-px flex-1 border-t border-dotted border-[#c7d0d5]" /></div>
                <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Field label="Nationality" required><select required value={form.nationality} onChange={(event) => updateForm('nationality', event.target.value)} className={selectClass}><option>American</option><option>Indian</option><option>Canadian</option><option>British</option><option>Other</option></select></Field>
                  <Field label="State"><input value={form.state} onChange={(event) => updateForm('state', event.target.value)} className={inputClass} placeholder="Enter State" /></Field>
                  <Field label="City" required><input required value={form.city} onChange={(event) => updateForm('city', event.target.value)} className={inputClass} placeholder="Enter City" /></Field>
                  <Field label="Area" required><input required value={form.area} onChange={(event) => updateForm('area', event.target.value)} className={inputClass} placeholder="Enter Area" /></Field>
                  <Field label="Address" required><input required value={form.address} onChange={(event) => updateForm('address', event.target.value)} className={inputClass} placeholder="Enter Address" /></Field>
                  <Field label="Pin Code"><input value={form.pinCode} onChange={(event) => updateForm('pinCode', event.target.value)} className={inputClass} placeholder="Enter Pin Code" /></Field>
                  <Field label="ID Proof"><select value={form.idProof} onChange={(event) => updateForm('idProof', event.target.value)} className={selectClass}><option value="">Select</option><option>Passport</option><option>Driver license</option><option>State ID</option><option>Other</option></select></Field>
                  <Field label="ID Proof No"><input value={form.idProofNumber} onChange={(event) => updateForm('idProofNumber', event.target.value)} className={inputClass} placeholder="Proof Number" /></Field>
                </div>
                <div className="my-4 flex items-center gap-3 text-[10px] font-semibold text-[#398f8a]"><span className="h-px flex-1 border-t border-dotted border-[#c7d0d5]" />Other Details<span className="h-px flex-1 border-t border-dotted border-[#c7d0d5]" /></div>
                <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2 xl:grid-cols-5">
                  <Field label="Payment Type" required><select required value={form.paymentType} onChange={(event) => updateForm('paymentType', event.target.value)} className={selectClass}><option value="">Select Payment Mode</option><option>Cash</option><option>Card</option><option>Insurance</option><option>Online</option></select></Field>
                  <Field label="Reg. Amount" required><input required type="number" min="0" step="0.01" value={form.registrationAmount} onChange={(event) => updateForm('registrationAmount', event.target.value)} className={`${inputClass} bg-[#f0f2f3]`} /></Field>
                  <Field label="Discount (%)"><input type="number" min="0" max="100" step="0.1" value={form.discount} onChange={(event) => updateForm('discount', event.target.value)} className={inputClass} /></Field>
                  <Field label="Total Amount"><input readOnly value={totalAmount} className={`${inputClass} bg-[#f0f2f3]`} /></Field>
                  <Field label="Referral Category" required><select required value={form.referralCategory} onChange={(event) => updateForm('referralCategory', event.target.value)} className={selectClass}><option>Walk-in</option><option>Referral</option><option>Online</option><option>Emergency</option><option>Corporate</option></select></Field>
                  <Field label="Remarks" className="sm:col-span-2 xl:col-span-3"><textarea value={form.remarks} onChange={(event) => updateForm('remarks', event.target.value)} className="min-h-[34px] rounded-sm border border-[#cfd3d6] px-2.5 py-2 text-[11px] text-[#3d474d] outline-none placeholder:text-[#9aa1a5] focus:border-[#4c9eaf]" placeholder="Enter Remarks" /></Field>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button type="submit" className="rounded-sm bg-[#17a79c] px-5 py-2 text-[10px] font-semibold text-white transition hover:bg-[#118a81]">Create Patient</button>
                  <button type="button" onClick={() => setForm(defaultPatientForm)} className="rounded-sm border border-[#d7dde0] px-4 py-2 text-[10px] text-[#637078] hover:bg-[#f5f7f8]">Clear Form</button>
                  {formNotice && <span role="status" className="text-[10px] font-medium text-[#218250]">{formNotice}</span>}
                </div>
              </form>
            )}

            {activeSection === 'Search Registered Patients' && (
              <section className="overflow-hidden rounded-lg border border-[#e1e5e8] bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0f2] p-4">
                  <div><h2 className="m-0 text-[13px] font-semibold text-[#354148]">Registered Patients</h2><p className="mb-0 mt-1 text-[9px] text-[#89949a]">{filteredPatients.length} patient records found</p></div>
                  <label className="flex h-8 items-center gap-2 rounded-md border border-[#e0e5e8] px-2.5 text-[#89949a]"><Search size={13} /><input value={patientSearch} onChange={(event) => setPatientSearch(event.target.value)} className="w-40 bg-transparent text-[9px] text-[#3d474d] outline-none placeholder:text-[#9aa2a7]" placeholder="Name, ID or phone" /></label>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[780px] border-collapse text-left">
                    <thead><tr className="bg-[#f8f9fa] text-[8px] uppercase tracking-wide text-[#88949a]"><th className="px-4 py-3">UMR Number</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Gender / DOB</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Blood Group</th><th className="px-4 py-3">Registered</th><th className="px-4 py-3">Action</th></tr></thead>
                    <tbody>{filteredPatients.map((patient) => (
                      <tr key={patient.id} className="border-t border-[#edf0f2] text-[9px]">
                        <td className="px-4 py-3 font-semibold text-[#267d9d]">{patient.id}</td>
                        <td className="px-4 py-3 font-medium text-[#465159]">{patient.title} {patient.firstName} {patient.middleName} {patient.surname}<span className="mt-1 block font-normal text-[#98a1a6]">{patient.email}</span></td>
                        <td className="px-4 py-3 text-[#66737a]">{patient.gender}<span className="mt-1 block text-[#98a1a6]">{patient.dateOfBirth}</span></td>
                        <td className="px-4 py-3 text-[#66737a]">{patient.contact}</td>
                        <td className="px-4 py-3 text-[#66737a]">{patient.bloodGroup || '—'}</td>
                        <td className="px-4 py-3 text-[#66737a]">{patient.registeredAt}</td>
                        <td className="px-4 py-3"><button onClick={() => { setSelectedPatientId(patient.id); setActiveSection('Patient Case Sheet') }} className="rounded border border-[#dce4e8] px-2.5 py-1.5 text-[8px] font-medium text-[#2879a5] hover:bg-[#f3f8fb]">Open Profile</button></td>
                      </tr>
                    ))}</tbody>
                  </table>
                  {filteredPatients.length === 0 && <p className="p-8 text-center text-[10px] text-[#89949a]">No patients found. Try another search.</p>}
                </div>
              </section>
            )}

            {activeSection === 'Patient Case Sheet' && selectedPatient && (
              <div className="space-y-4">
                <section className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-[#e1e5e8] bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 place-items-center rounded-full bg-[#e6f4f2] text-[#178a83]"><HeartPulse size={22} /></span>
                    <div><span className="text-[8px] font-semibold uppercase tracking-wide text-[#398f8a]">Patient profile · {selectedPatient.id}</span><h2 className="mb-0 mt-1 text-base font-bold text-[#354148]">{selectedPatient.title} {selectedPatient.firstName} {selectedPatient.middleName} {selectedPatient.surname}</h2><p className="mb-0 mt-1 text-[9px] text-[#829097]">{selectedPatient.gender} · {calculateAge(selectedPatient.dateOfBirth)} · {selectedPatient.contact}</p></div>
                  </div>
                  <button onClick={() => setActiveSection('Search Registered Patients')} className="flex items-center gap-1.5 rounded-md border border-[#e0e5e8] px-3 py-2 text-[9px] text-[#66747b] hover:bg-[#f5f7f8]"><ArrowLeft size={12} />Patient list</button>
                </section>
                <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {[
                    ['Blood group', selectedPatient.bloodGroup || 'Not recorded'],
                    ['Email', selectedPatient.email || 'Not provided'],
                    ['Emergency contact', selectedPatient.emergencyNumber || 'Not provided'],
                    ['Address', `${selectedPatient.city}, ${selectedPatient.state}`],
                  ].map(([label, value]) => <article key={label} className="rounded-lg border border-[#e1e5e8] bg-white p-3"><span className="block text-[8px] uppercase tracking-wide text-[#929ca2]">{label}</span><strong className="mt-1 block truncate text-[10px] font-semibold text-[#49565d]">{value}</strong></article>)}
                </section>
                <section className="rounded-lg border border-[#e1e5e8] bg-white p-4 shadow-sm">
                  <h3 className="m-0 flex items-center gap-2 text-[12px] font-semibold text-[#39464d]"><ClipboardList size={14} className="text-[#2983aa]" />Medical history</h3>
                  <ol className="mb-0 mt-4 space-y-3 border-l border-[#dce7e4] pl-4">
                    {(patientHistory[selectedPatient.id] ?? selectedPatient.history).map((entry, index) => <li key={`${selectedPatient.id}-${index}`} className="relative text-[10px] text-[#59666d]"><span className="absolute -left-[20px] top-1 size-2 rounded-full border-2 border-white bg-[#31a17b] ring-1 ring-[#31a17b]/30" />{entry}<span className="mt-1 block text-[8px] text-[#9aa4aa]">{index === 0 ? selectedPatient.registeredAt : 'Patient record'}</span></li>)}
                  </ol>
                </section>
                <section className="rounded-lg border border-[#e1e5e8] bg-white p-4 shadow-sm">
                  <h3 className="m-0 text-[12px] font-semibold text-[#39464d]">Registration &amp; address</h3>
                  <div className="mt-3 grid gap-3 text-[9px] sm:grid-cols-2 lg:grid-cols-4">
                    <p className="m-0"><span className="text-[#929ca2]">Registered</span><strong className="mt-1 block text-[#56636a]">{selectedPatient.registeredAt}</strong></p>
                    <p className="m-0"><span className="text-[#929ca2]">Payment</span><strong className="mt-1 block text-[#56636a]">{selectedPatient.paymentType} · ${selectedPatient.registrationAmount.toFixed(2)}</strong></p>
                    <p className="m-0"><span className="text-[#929ca2]">ID proof</span><strong className="mt-1 block text-[#56636a]">{selectedPatient.idProof || 'Not recorded'} {selectedPatient.idProofNumber}</strong></p>
                    <p className="m-0"><span className="text-[#929ca2]">Address</span><strong className="mt-1 block text-[#56636a]">{selectedPatient.address}, {selectedPatient.area}, {selectedPatient.city} {selectedPatient.pinCode}</strong></p>
                  </div>
                </section>
              </div>
            )}

            {activeSection === 'Old Patients' && (
              <PatientTable patients={filteredPatients.filter((patient) => patient.registeredAt.slice(0, 4) <= '2023')} onOpen={(patient) => { setSelectedPatientId(patient.id); setActiveSection('Patient Case Sheet') }} />
            )}

            {activeSection === 'UMR Transaction List' && (
              <section className="overflow-x-auto rounded-lg border border-[#e1e5e8] bg-white shadow-sm">
                <table className="w-full min-w-[650px] border-collapse text-left">
                  <thead><tr className="bg-[#f8f9fa] text-[8px] uppercase tracking-wide text-[#88949a]"><th className="px-4 py-3">Transaction</th><th className="px-4 py-3">Patient / UMR</th><th className="px-4 py-3">Payment mode</th><th className="px-4 py-3">Registration fee</th><th className="px-4 py-3">Date</th></tr></thead>
                  <tbody>{patients.map((patient) => <tr key={patient.id} className="border-t border-[#edf0f2] text-[9px]"><td className="px-4 py-3 font-semibold text-[#4d5a61]">TX-{patient.id.slice(-6)}</td><td className="px-4 py-3 text-[#536169]">{patient.firstName} {patient.surname}<span className="mt-1 block text-[#939da3]">{patient.id}</span></td><td className="px-4 py-3 text-[#66737a]">{patient.paymentType}</td><td className="px-4 py-3 font-medium text-[#536169]">${(patient.registrationAmount * (1 - patient.discount / 100)).toFixed(2)}</td><td className="px-4 py-3 text-[#66737a]">{patient.registeredAt}</td></tr>)}</tbody>
                </table>
              </section>
            )}

            {!['New Patient Registration', 'Search Registered Patients', 'Patient Case Sheet', 'Old Patients', 'UMR Transaction List'].includes(activeSection) && (
              <section className="rounded-lg border border-[#e1e5e8] bg-white p-5 shadow-sm sm:p-7">
                <span className="grid size-10 place-items-center rounded-lg bg-[#eaf4fb] text-[#2679a5]"><BadgeCheck size={18} /></span>
                <h2 className="mb-0 mt-4 text-base font-bold text-[#354148]">{activeSection}</h2>
                <p className="mb-0 mt-2 max-w-xl text-[10px] leading-relaxed text-[#7f8b91]">
                  {activeSection === 'Pre-Registration Queue' ? 'Review patients who started registration but have not completed their profile.' : 'Patient service workspace for registration and account administration.'}
                </p>
                {activeSection === 'Wallet Registration' && (
                  <div className="mt-4 flex max-w-lg flex-wrap items-end gap-3 rounded-md bg-[#f6f8f9] p-4">
                    <label className="grid flex-1 gap-1 text-[9px] text-[#65727a]">Patient<select className={selectClass} value={selectedPatientId} onChange={(event) => setSelectedPatientId(event.target.value)}>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.firstName} {patient.surname} · {patient.id}</option>)}</select></label>
                    <label className="grid gap-1 text-[9px] text-[#65727a]">Wallet amount<input type="number" min="0" className={inputClass} placeholder="Amount" /></label>
                    <button onClick={() => { setFormNotice('Wallet registration recorded.'); window.setTimeout(() => setFormNotice(''), 3500) }} className="h-[34px] rounded-sm bg-[#17a79c] px-4 text-[9px] font-semibold text-white hover:bg-[#118a81]">Register wallet</button>
                  </div>
                )}
                {activeSection === 'Loyalty Verification' && <label className="mt-4 flex max-w-sm items-center gap-2 rounded-md border border-[#dfe5e8] px-3"><Search size={13} className="text-[#8b969c]" /><input className="h-9 min-w-0 flex-1 text-[10px] outline-none" placeholder="Enter patient ID or loyalty number" /></label>}
                <div className="mt-5 flex flex-wrap gap-2">
                  <button onClick={() => setActiveSection('New Patient Registration')} className="flex items-center gap-1.5 rounded-md bg-[#126caf] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#0f5e98]"><UserPlus size={12} />New Patient Registration</button>
                  <button onClick={() => setActiveSection('Search Registered Patients')} className="flex items-center gap-1.5 rounded-md border border-[#dfe5e8] px-3 py-2 text-[9px] text-[#68757d] hover:bg-[#f4f6f7]"><Search size={12} />Search Patients</button>
                </div>
              </section>
            )}
          </>
        )}
      </main>
      {formNotice && <div role="status" className="fixed bottom-5 right-5 z-40 max-w-[calc(100vw-40px)] rounded-lg bg-[#245f47] px-4 py-3 text-[10px] font-medium text-white shadow-xl">{formNotice}</div>}
    </div>
  )
}

function PatientTable({
  patients,
  onOpen,
}: {
  patients: PatientRecord[]
  onOpen: (patient: PatientRecord) => void
}) {
  return (
    <section className="overflow-x-auto rounded-lg border border-[#e1e5e8] bg-white shadow-sm">
      <table className="w-full min-w-[650px] border-collapse text-left">
        <thead><tr className="bg-[#f8f9fa] text-[8px] uppercase tracking-wide text-[#88949a]"><th className="px-4 py-3">UMR Number</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Last registration</th><th className="px-4 py-3">Case sheet</th></tr></thead>
        <tbody>{patients.map((patient) => <tr key={patient.id} className="border-t border-[#edf0f2] text-[9px]"><td className="px-4 py-3 font-semibold text-[#267d9d]">{patient.id}</td><td className="px-4 py-3 text-[#536169]">{patient.title} {patient.firstName} {patient.surname}</td><td className="px-4 py-3 text-[#66737a]">{patient.contact}</td><td className="px-4 py-3 text-[#66737a]">{patient.registeredAt}</td><td className="px-4 py-3"><button onClick={() => onOpen(patient)} className="rounded border border-[#dce4e8] px-2.5 py-1.5 text-[8px] font-medium text-[#2879a5] hover:bg-[#f3f8fb]">View history</button></td></tr>)}</tbody>
      </table>
      {patients.length === 0 && <p className="p-8 text-center text-[10px] text-[#89949a]">No patients found.</p>}
    </section>
  )
}

export default PatientManagement
