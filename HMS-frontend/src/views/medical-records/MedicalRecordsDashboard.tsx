import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  Check,
  ClipboardList,
  Clock3,
  CreditCard,
  Download,
  FilePlus2,
  FileBarChart,
  FileText,
  FlaskConical,
  HeartPulse,
  Home,
  LogOut,
  MessageCircle,
  Pill,
  Plus,
  Search,
  Settings,
  Stethoscope,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react'
import { patientService } from '../../services/patientService'
import { medicalRecordService } from '../../services/medicalRecordService'
import { isLocalDemoMode } from '../../services/api'
import { pharmacyService } from '../../services/pharmacyService'
import type { Patient } from '../../models/patient'
import type { MedicalRecord as ApiMedicalRecord, PatientVitals } from '../../models/clinical'

type VitalEntry = {
  date: string
  bloodPressure: string
  heartRate: string
  temperature: string
  oxygen: string
}

type MedicalRecord = {
  id: string
  patientNumber?: string
  doctorId?: number
  name: string
  age: number
  gender: string
  bloodGroup: string
  phone: string
  email: string
  diagnosis: string
  treatment: string
  allergies: string[]
  medications: string[]
  history: string[]
  vitals: VitalEntry[]
}

function mapPatientRecord(patient: Patient, clinicalRecords: ApiMedicalRecord[]): MedicalRecord {
  const patientRecords = clinicalRecords.filter((record) => record.patientId === patient.id)
  const latest = patientRecords[0]
  const age = patient.dateOfBirth
    ? Math.max(0, new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear())
    : 0
  return {
    id: String(patient.id),
    patientNumber: patient.patientNumber,
    doctorId: latest?.doctorId,
    name: `${patient.firstName} ${patient.lastName}`,
    age,
    gender: patient.gender.replaceAll('_', ' '),
    bloodGroup: patient.bloodType ?? 'Not recorded',
    phone: patient.phone,
    email: patient.email ?? '',
    diagnosis: latest?.diagnosis ?? 'No diagnosis on record',
    treatment: latest?.treatmentPlan ?? 'No treatment plan recorded.',
    allergies: [],
    medications: [],
    history: patientRecords.map((record) => record.clinicalNotes || record.diagnosis),
    vitals: [],
  }
}

function mapVitals(row: PatientVitals): VitalEntry {
  return {
    date: new Date(row.measuredAt).toLocaleDateString(),
    bloodPressure: row.systolicBloodPressure !== null && row.diastolicBloodPressure !== null
      ? `${row.systolicBloodPressure}/${row.diastolicBloodPressure}`
      : '—',
    heartRate: row.heartRate === null ? '—' : `${row.heartRate} bpm`,
    temperature: row.temperatureCelsius === null ? '—' : `${row.temperatureCelsius} °C`,
    oxygen: row.oxygenSaturationPercent === null ? '—' : `${row.oxygenSaturationPercent}%`,
  }
}

type MedicalPage = 'Dashboard' | 'Patients' | 'Appointments' | 'Reports' | 'Clinical Notes' | 'Vitals Monitor' | 'Doctor Chat' | 'Telemedicine' | 'Settings'
type MedicalModal = { kind: 'note' } | { kind: 'vitals' } | { kind: 'prescription' } | null

const initialRecords: MedicalRecord[] = [
  {
    id: 'MR-24081',
    name: 'Sophia Rodriguez',
    age: 33,
    gender: 'Female',
    bloodGroup: 'O+',
    phone: '555 014 2281',
    email: 'sophia.rodriguez@example.com',
    diagnosis: 'Seasonal allergic rhinitis',
    treatment: 'Continue antihistamine as needed. Review symptoms in 4 weeks.',
    allergies: ['Pollen'],
    medications: ['Cetirizine 10 mg · once daily as needed'],
    history: ['Annual wellness visit completed', 'Allergy symptoms reviewed', 'CBC and metabolic panel ordered'],
    vitals: [
      { date: '2026-12-02', bloodPressure: '118/76', heartRate: '72 bpm', temperature: '36.7 °C', oxygen: '98%' },
      { date: '2026-10-12', bloodPressure: '120/78', heartRate: '74 bpm', temperature: '36.8 °C', oxygen: '99%' },
    ],
  },
  {
    id: 'MR-24080',
    name: 'Emily Chen',
    age: 41,
    gender: 'Female',
    bloodGroup: 'B+',
    phone: '555 019 1183',
    email: 'emily.chen@example.com',
    diagnosis: 'Migraine without aura',
    treatment: 'Maintain symptom diary; hydration and sleep hygiene reviewed.',
    allergies: ['No known allergies'],
    medications: ['Ibuprofen 400 mg · as directed'],
    history: ['Neurology consultation', 'Headache history reviewed', 'Follow-up scheduled'],
    vitals: [
      { date: '2026-11-28', bloodPressure: '116/74', heartRate: '78 bpm', temperature: '36.6 °C', oxygen: '99%' },
    ],
  },
  {
    id: 'MR-24079',
    name: 'James Wilson',
    age: 48,
    gender: 'Male',
    bloodGroup: 'A+',
    phone: '555 018 4092',
    email: 'james.wilson@example.com',
    diagnosis: 'Essential hypertension',
    treatment: 'Continue current care plan and monitor blood pressure at home.',
    allergies: [],
    medications: ['Lisinopril 10 mg · once daily'],
    history: ['Blood pressure follow-up', 'Medication reviewed', 'Lifestyle counselling provided'],
    vitals: [
      { date: '2026-11-25', bloodPressure: '132/84', heartRate: '76 bpm', temperature: '36.5 °C', oxygen: '98%' },
    ],
  },
]

const upcomingVisits = [
  { patient: 'Sophia Rodriguez', reason: 'Follow-up visit', date: 'Dec 04, 2026', time: '10:30 AM', status: 'Confirmed' },
  { patient: 'Emily Chen', reason: 'Consultation', date: 'Dec 04, 2026', time: '11:15 AM', status: 'Confirmed' },
  { patient: 'James Wilson', reason: 'Blood pressure review', date: 'Dec 05, 2026', time: '09:45 AM', status: 'Pending' },
]

const doctorNavigation: { label: MedicalPage | 'Logout'; icon: typeof Home }[] = [
  { label: 'Dashboard', icon: Home },
  { label: 'Patients', icon: Users },
  { label: 'Appointments', icon: CalendarCheck },
  { label: 'Reports', icon: FileText },
  { label: 'Clinical Notes', icon: ClipboardList },
  { label: 'Vitals Monitor', icon: HeartPulse },
  { label: 'Doctor Chat', icon: MessageCircle },
  { label: 'Telemedicine', icon: Video },
  { label: 'Settings', icon: Settings },
  { label: 'Logout', icon: LogOut },
]

function MedicalRecordsDashboard({
  onBack,
  onLogout,
  onPatients,
  onAppointments,
  onPharmacy,
  onLaboratory,
  onBilling,
  onReports,
}: {
  onBack: () => void
  onLogout?: () => void
  onPatients: () => void
  onAppointments: () => void
  onPharmacy: () => void
  onLaboratory: () => void
  onBilling: () => void
  onReports: () => void
}) {
  const [records, setRecords] = useState(isLocalDemoMode ? initialRecords : [])
  const [patientRows, setPatientRows] = useState<Patient[]>([])
  const [activePage, setActivePage] = useState<MedicalPage>('Dashboard')
  const [selectedPatientId, setSelectedPatientId] = useState(isLocalDemoMode ? initialRecords[0].id : '')
  const [patientSearch, setPatientSearch] = useState('')
  const [modal, setModal] = useState<MedicalModal>(null)
  const [notice, setNotice] = useState('')
  const [consultingPatient, setConsultingPatient] = useState('')
  const [chatText, setChatText] = useState('')
  const [messages, setMessages] = useState([
    { sender: 'Sophia Rodriguez', message: 'Should I continue taking the allergy medicine each day?', time: '10:24 AM' },
    { sender: 'Dr. John Doe', message: 'Please take it only when symptoms occur, as discussed.', time: '10:29 AM' },
  ])
  const [settings, setSettings] = useState({ visitReminders: true, criticalVitals: true, shareReports: false })
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    Promise.all([patientService.list({ limit: 100 }), medicalRecordService.list({ limit: 500 })])
      .then(([patients, clinicalRecords]) => {
        setPatientRows(patients)
        const mapped = patients.map((patient) => mapPatientRecord(patient, clinicalRecords))
        setRecords(mapped)
        if (mapped[0]) setSelectedPatientId(mapped[0].id)
        setApiError('')
      })
      .catch((error: unknown) => setApiError(error instanceof Error ? error.message : 'Could not load clinical records.'))
  }, [])

  useEffect(() => {
    if (!/^\d+$/.test(selectedPatientId)) return
    const patientId = Number(selectedPatientId)
    Promise.all([medicalRecordService.vitals(patientId), medicalRecordService.allergies(patientId)])
      .then(([vitals, allergies]) => {
        setRecords((current) => current.map((record) => record.id === selectedPatientId
          ? {
              ...record,
              vitals: vitals.map(mapVitals),
              allergies: allergies.map((allergy) => allergy.allergen),
            }
          : record))
      })
      .catch((error: unknown) => setApiError(error instanceof Error ? error.message : 'Could not load patient vitals and allergies.'))
  }, [selectedPatientId])

  const selectedPatient = records.find((record) => record.id === selectedPatientId) ?? records[0]
  const filteredRecords = useMemo(() => records.filter((record) => `${record.name} ${record.id} ${record.phone} ${record.diagnosis}`.toLowerCase().includes(patientSearch.toLowerCase())), [patientSearch, records])
  const activeConsults = consultingPatient ? 1 : 0
  const pendingReports = Math.max(0, records.filter((record) => record.vitals.length > 0).length)

  function showNotice(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  async function appendNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const note = String(formData.get('note')).trim()
    const patientId = String(formData.get('patientId'))
    if (!note) return
    const patient = records.find((record) => record.id === patientId)
    if (!patient || !/^\d+$/.test(patientId)) {
      setApiError('Select a live patient record before saving a clinical note.')
      return
    }
    try {
      await medicalRecordService.create({
        patientId: Number(patientId),
        doctorId: patient.doctorId,
        diagnosis: patient.diagnosis === 'No diagnosis on record' ? 'Clinical note' : patient.diagnosis,
        clinicalNotes: note,
      })
      const clinicalRecords = await medicalRecordService.list({ limit: 500 })
      setRecords(patientRows.map((row) => mapPatientRecord(row, clinicalRecords)))
      setSelectedPatientId(patientId)
      setModal(null)
      showNotice('Clinical note added to patient history.')
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not save the clinical note.')
    }
  }

  async function addVitals(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const patientId = String(formData.get('patientId'))
    if (!/^\d+$/.test(patientId)) {
      setApiError('Select a live patient record before saving vitals.')
      return
    }
    const bloodPressure = String(formData.get('bloodPressure')).split('/')
    try {
      await medicalRecordService.addVitals(Number(patientId), {
        systolicBloodPressure: Number(bloodPressure[0]),
        diastolicBloodPressure: Number(bloodPressure[1]),
        heartRate: Number(formData.get('heartRate')),
        temperatureCelsius: Number(formData.get('temperature')),
        oxygenSaturationPercent: Number(formData.get('oxygen')),
      })
      const vitals = await medicalRecordService.vitals(Number(patientId))
      setRecords((current) => current.map((record) => record.id === patientId
        ? { ...record, vitals: vitals.map(mapVitals), history: ['Vitals recorded', ...record.history] }
        : record))
      setSelectedPatientId(patientId)
      setModal(null)
      showNotice('Vitals saved to the patient record.')
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not save patient vitals.')
    }
  }

  async function addPrescription(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const patientId = String(formData.get('patientId'))
    const medicine = String(formData.get('medicine'))
    const dose = String(formData.get('dose'))
    const instructions = String(formData.get('instructions'))
    const patient = records.find((record) => record.id === patientId)
    if (!patient || !/^\d+$/.test(patientId)) {
      setApiError('Select a live patient record before writing a prescription.')
      return
    }
    try {
      const medicines = await pharmacyService.medicines({ search: medicine, limit: 100 })
      const selectedMedicine = medicines.find((row) => row.name.toLowerCase() === medicine.toLowerCase())
      if (!selectedMedicine) throw new Error('Medicine was not found in the pharmacy catalog.')
      await pharmacyService.createPrescription({
        patientId: Number(patientId),
        doctorId: patient.doctorId,
        items: [{
          medicineId: selectedMedicine.id,
          dosage: dose,
          frequency: instructions,
          quantity: Number(formData.get('quantity')),
          instructions,
        }],
      })
      setRecords((current) => current.map((record) => record.id === patientId
        ? { ...record, medications: [`${medicine} · ${dose} · ${instructions}`, ...record.medications], history: [`Prescription added: ${medicine}`, ...record.history] }
        : record))
      setSelectedPatientId(patientId)
      setModal(null)
      showNotice('Prescription saved to the hospital system.')
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not save the prescription.')
    }
  }

  function exportReport() {
    const rows = [
      ['Patient ID', 'Patient', 'Diagnosis', 'Treatment'],
      ...records.map((record) => [record.id, record.name, record.diagnosis, record.treatment]),
    ]
    const csv = rows.map((row) => row.map((field) => `"${field.replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'medical-records-report.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  function navigate(module: MedicalPage | 'Logout' | 'Pharmacy' | 'Lab' | 'Billing' | 'Hospital Reports') {
    if (module === 'Logout') {
      const signOut = onLogout ?? onBack
      signOut()
      return
    }
    if (module === 'Patients') {
      onPatients()
      return
    }
    if (module === 'Appointments') {
      onAppointments()
      return
    }
    if (module === 'Pharmacy') {
      onPharmacy()
      return
    }
    if (module === 'Lab') {
      onLaboratory()
      return
    }
    if (module === 'Billing') {
      onBilling()
      return
    }
    if (module === 'Hospital Reports') {
      onReports()
      return
    }
    setActivePage(module)
  }

  const pageDescription: Record<MedicalPage, string> = {
    Dashboard: 'Welcome, Dr. John Doe. Your patient care overview.',
    Patients: 'Search patient records and review their medical history.',
    Appointments: 'Manage your upcoming patient appointments.',
    Reports: 'Generate and download patient medical reports.',
    'Clinical Notes': 'Record diagnoses, treatment plans and clinical observations.',
    'Vitals Monitor': 'Review and record patient vital signs.',
    'Doctor Chat': 'Secure conversations with your patients.',
    Telemedicine: 'Start and manage virtual patient consultations.',
    Settings: 'Configure your clinical workspace preferences.',
  }

  return (
    <div className="min-h-screen bg-[#f5f7fa] font-sans text-[#263238]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[263px] flex-col bg-[#343a40] text-white lg:flex">
        <div className="flex h-[70px] items-center gap-2 border-b border-white/10 px-5">
          <Stethoscope size={22} className="text-white" />
          <strong className="text-[17px] font-bold tracking-tight">Doctor Panel</strong>
        </div>
        <nav className="flex flex-col gap-1 py-2" aria-label="Doctor workspace">
          {doctorNavigation.map(({ label, icon: Icon }) => (
            <button key={label} onClick={() => navigate(label)} aria-current={activePage === label ? 'page' : undefined} className={`flex h-[49px] items-center gap-3 border-l-4 px-5 text-left text-[12px] transition ${activePage === label ? 'border-[#188e6c] bg-[#484f55] font-semibold text-white' : 'border-transparent text-white/80 hover:bg-white/5 hover:text-white'}`}>
              <Icon size={16} />{label}
              {label === 'Patients' && <span className="ml-auto rounded-md bg-[#2879ea] px-2 py-1 text-[9px] font-semibold text-white">{records.length * 8}</span>}
              {label === 'Appointments' && <span className="ml-auto rounded-md bg-[#efb51c] px-2 py-1 text-[9px] font-semibold text-white">{upcomingVisits.length + 2}</span>}
              {label === 'Doctor Chat' && <span className="ml-auto rounded-md bg-[#24986e] px-2 py-1 text-[9px] font-semibold text-white">2</span>}
            </button>
          ))}
        </nav>
        <div className="mt-4 border-t border-white/10 px-3 pt-3">
          <span className="px-2 text-[8px] font-semibold uppercase tracking-wide text-white/45">Hospital modules</span>
          <div className="mt-1 flex flex-col gap-0.5">
            {[
              ['Patients', Users],
              ['Appointments', CalendarCheck],
              ['Pharmacy', Pill],
              ['Laboratory', FlaskConical],
              ['Billing', CreditCard],
              ['Hospital Reports', FileBarChart],
            ].map(([label, icon]) => {
              const ModuleIcon = icon
              return <button key={String(label)} onClick={() => navigate(label === 'Laboratory' ? 'Lab' : String(label) as MedicalPage | 'Billing' | 'Hospital Reports')} className="flex h-8 items-center gap-3 rounded-md px-2.5 text-left text-[9px] text-white/70 hover:bg-white/10 hover:text-white"><ModuleIcon size={13} />{String(label)}</button>
            })}
          </div>
        </div>
        <button onClick={onBack} className="mx-3 mb-4 mt-auto flex items-center gap-2 rounded-md border border-white/15 px-3 py-2.5 text-left text-[9px] text-white/70 hover:bg-white/10"><ArrowLeft size={13} />Hospital Admin</button>
      </aside>

      <header className="fixed inset-x-0 top-0 z-20 flex h-[62px] items-center justify-between border-b border-[#e7ebef] bg-white px-4 lg:left-[263px] lg:px-7">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-[#e7f2ef] text-[#188765] lg:hidden"><Stethoscope size={17} /></span>
          <div><strong className="block text-[12px] font-bold text-[#3a454b]">Doctor Portal</strong><span className="hidden text-[8px] text-[#8b969c] sm:block">City General Hospital</span></div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-md bg-[#f5f7f8] px-3 py-2 text-[9px] text-[#66737b] sm:flex"><CalendarDays size={12} />{new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())}</span>
          <button className="grid size-8 place-items-center rounded-lg text-[#637078] hover:bg-[#f1f3f5]" aria-label="Notifications"><Bell size={15} /></button>
          <button onClick={() => setActivePage('Settings')} className="grid size-8 place-items-center rounded-lg text-[#637078] hover:bg-[#f1f3f5]" aria-label="Settings"><Settings size={15} /></button>
          <button onClick={onBack} className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-[#4fc49c] to-[#168765] text-[9px] font-bold text-white" aria-label="Return to hospital dashboard">JD</button>
        </div>
      </header>

      <nav className="fixed inset-x-0 top-[62px] z-20 flex gap-1 overflow-x-auto border-b border-[#e7ebef] bg-[#343a40] px-2 py-1.5 text-white lg:hidden" aria-label="Doctor workspace">
        {doctorNavigation.map(({ label, icon: Icon }) => (
          <button key={label} onClick={() => navigate(label)} className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] ${activePage === label ? 'bg-white/20 font-semibold' : 'text-white/75'}`}><Icon size={12} />{label}</button>
        ))}
        <button onClick={() => navigate('Pharmacy')} className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] text-white/75"><Pill size={12} />Pharmacy</button>
        <button onClick={() => navigate('Lab')} className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] text-white/75"><FlaskConical size={12} />Laboratory</button>
        <button onClick={() => navigate('Billing')} className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] text-white/75"><CreditCard size={12} />Billing</button>
        <button onClick={() => navigate('Hospital Reports')} className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] text-white/75"><FileBarChart size={12} />Reports</button>
      </nav>

      <main className="min-h-screen px-4 pb-8 pt-[126px] sm:px-6 lg:ml-[263px] lg:px-7 lg:pt-[82px]">
        {apiError && <p role="alert" className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[9px] text-rose-700">{apiError}</p>}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[8px] font-semibold uppercase tracking-[1.2px] text-[#4c9079]"><HeartPulse size={12} />Clinical workspace</div>
            <h1 className="m-0 text-[21px] font-bold tracking-tight text-[#253139]">{activePage}</h1>
            <p className="mb-0 mt-1 text-[10px] text-[#7d898f]">{pageDescription[activePage]}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {activePage === 'Patients' && <label className="flex h-8 items-center gap-2 rounded-md border border-[#e1e6e9] bg-white px-2.5 text-[#89949a]"><Search size={12} /><input value={patientSearch} onChange={(event) => setPatientSearch(event.target.value)} className="w-36 bg-transparent text-[9px] text-[#3d474d] outline-none placeholder:text-[#9aa2a7]" placeholder="Search patients" /></label>}
            {activePage === 'Reports' && <button onClick={exportReport} className="flex items-center gap-1.5 rounded-md bg-[#137d5c] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#10694d]"><Download size={12} />Export CSV</button>}
          </div>
        </div>

        {activePage === 'Dashboard' && (
          <>
            <section className="mb-5 flex flex-wrap items-center gap-4 rounded-xl bg-gradient-to-r from-[#16865b] to-[#126bd1] p-4 text-white shadow-md sm:p-5 lg:px-6">
              <span className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-white/80 bg-white/15 text-[18px] font-bold">JD</span>
              <div className="min-w-0 flex-1">
                <h2 className="mb-0 text-[20px] font-bold tracking-tight sm:text-[23px]">Welcome, Dr. John Doe</h2>
                <p className="mb-0 mt-1 text-[10px] text-white/90 sm:text-xs"><Stethoscope size={12} className="mr-1 inline" />Cardiologist · 10 Years Experience</p>
                <p className="mb-0 mt-1 text-[10px] text-white/90 sm:text-xs"><Building2 size={12} className="mr-1 inline" />City General Hospital</p>
              </div>
              <div className="hidden items-center gap-2 rounded-lg bg-white/95 px-3 py-2 text-[9px] text-[#46545b] md:flex"><CalendarDays size={13} />Today: {new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())}</div>
            </section>

            <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
              {[
                { label: 'Patient Records', description: 'Access and manage all your patient details here.', badges: ['24 Active', '5 New'], icon: Users, tone: 'text-[#17875e]', click: onPatients },
                { label: 'Appointments', description: 'Manage all your upcoming patient appointments.', badges: [`${upcomingVisits.length + 2} Today`, '12 This Week'], icon: CalendarCheck, tone: 'text-[#17875e]', click: onAppointments },
                { label: 'Medical Reports', description: 'Generate, upload and share patient reports securely.', badges: [`${pendingReports} Pending`], icon: FilePlus2, tone: 'text-[#17875e]', click: () => setActivePage('Reports') },
                { label: 'Vitals Monitor', description: 'Monitor patient vitals using real-time data graphs.', badges: [`${activeConsults + 2} Active`], icon: HeartPulse, tone: 'text-[#17875e]', click: () => setActivePage('Vitals Monitor') },
              ].map(({ label, description, badges, icon: Icon, tone, click }) => (
                <button key={label} onClick={click} className="flex min-h-[178px] flex-col items-center justify-center rounded-xl border border-[#e8edf0] bg-white p-4 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <Icon size={31} className={tone} />
                  <strong className="mt-2 text-[14px] font-semibold text-[#303c42]">{label}</strong>
                  <span className="mt-2 max-w-[220px] text-[10px] leading-relaxed text-[#69767d]">{description}</span>
                  <span className="mt-3 flex flex-wrap justify-center gap-1.5">{badges.map((badge) => <span key={badge} className={`rounded-md px-2 py-1 text-[8px] font-semibold ${badge.toLowerCase().includes('pending') ? 'bg-[#fde9eb] text-[#c74f59]' : 'bg-[#eaf4fb] text-[#2179b9]'}`}>{badge}</span>)}</span>
                </button>
              ))}
            </section>

            <section className="mb-5">
              <h2 className="mb-3 text-[15px] font-semibold text-[#303c42]">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-6">
                {[
                  { label: 'New Patient', icon: UserPlus, tone: 'border-[#4b8ee4] text-[#3478c8]', click: onPatients },
                  { label: 'New Appointment', icon: CalendarCheck, tone: 'border-[#57a67a] text-[#368857]', click: onAppointments },
                  { label: 'Write Rx', icon: Pill, tone: 'border-[#56c3d1] text-[#2eafc0]', click: () => setModal({ kind: 'prescription' }) },
                  { label: 'Generate Report', icon: FileText, tone: 'border-[#e7c652] text-[#c79e27]', click: () => setActivePage('Reports') },
                  { label: 'Clinical Note', icon: ClipboardList, tone: 'border-[#d76672] text-[#c5525f]', click: () => setModal({ kind: 'note' }) },
                  { label: 'Start Consult', icon: Video, tone: 'border-[#aab2b8] text-[#6f7a81]', click: () => { setConsultingPatient(selectedPatientId); setActivePage('Telemedicine') } },
                ].map(({ label, icon: Icon, tone, click }) => (
                  <button key={label} onClick={click} className={`flex min-h-[72px] flex-col items-center justify-center gap-2 rounded-md border bg-white px-2 py-3 text-[9px] font-medium transition hover:bg-[#f8fafc] ${tone}`}><Icon size={19} />{label}</button>
                ))}
              </div>
            </section>

            <div className="grid gap-4 2xl:grid-cols-2">
              <section className="overflow-hidden rounded-xl border border-[#e6ebef] bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-[#edf0f2] px-4 py-3"><h2 className="m-0 text-[12px] font-semibold text-[#354148]">Upcoming Appointments</h2><button onClick={onAppointments} className="rounded border border-[#d6e0e8] px-2.5 py-1.5 text-[8px] text-[#3478c8] hover:bg-[#f4f8fc]">View All</button></div>
                <div className="divide-y divide-[#f0f2f4]">{upcomingVisits.map((visit) => <div key={visit.patient} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"><div><strong className="block text-[9px] text-[#46535a]">{visit.patient}</strong><span className="mt-1 block text-[8px] text-[#8a959b]">{visit.reason}</span></div><div className="text-right"><span className="block text-[8px] text-[#59666d]">{visit.date} · {visit.time}</span><span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[7px] ${visit.status === 'Confirmed' ? 'bg-[#eaf5ed] text-[#388456]' : 'bg-[#fff4df] text-[#9b7528]'}`}>{visit.status}</span></div></div>)}</div>
              </section>
              <section className="overflow-hidden rounded-xl border border-[#e6ebef] bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-[#edf0f2] px-4 py-3"><h2 className="m-0 text-[12px] font-semibold text-[#354148]">Recent Patients</h2><button onClick={onPatients} className="rounded border border-[#d6e0e8] px-2.5 py-1.5 text-[8px] text-[#3478c8] hover:bg-[#f4f8fc]">View All</button></div>
                <div className="grid grid-cols-[1.5fr_1fr_auto] bg-[#19875e] px-4 py-2 text-[8px] font-semibold text-white"><span>Patient</span><span>Last visit</span><span>Status</span></div>
                {records.slice(0, 3).map((record) => <button key={record.id} onClick={() => { setSelectedPatientId(record.id); setActivePage('Patients') }} className="grid w-full grid-cols-[1.5fr_1fr_auto] items-center border-b border-[#f0f2f4] px-4 py-3 text-left last:border-0"><span><strong className="block text-[9px] text-[#46535a]">{record.name}</strong><small className="text-[8px] text-[#929ca2]">{record.id}</small></span><span className="text-[8px] text-[#718087]">{record.vitals[0]?.date}</span><span className="rounded-full bg-[#eaf5ed] px-2 py-1 text-[7px] text-[#388456]">Active</span></button>)}
              </section>
            </div>
          </>
        )}

        {activePage === 'Patients' && (
          <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
            <section className="overflow-hidden rounded-xl border border-[#e6ebef] bg-white shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-[#edf0f2] p-3.5"><div><h2 className="m-0 text-[12px] font-semibold text-[#354148]">Patient Records</h2><p className="mb-0 mt-1 text-[8px] text-[#89949a]">{filteredRecords.length} patients found</p></div><label className="flex h-8 items-center gap-1.5 rounded-md border border-[#e3e8ec] px-2 text-[#89949a]"><Search size={12} /><input value={patientSearch} onChange={(event) => setPatientSearch(event.target.value)} className="w-28 bg-transparent text-[8px] text-[#46535a] outline-none placeholder:text-[#a0a9ae] sm:w-36" placeholder="Search patient" /></label></div>
              <div className="divide-y divide-[#edf0f2]">{filteredRecords.map((record) => <button key={record.id} onClick={() => setSelectedPatientId(record.id)} className={`flex w-full items-center gap-3 p-3 text-left transition ${selectedPatientId === record.id ? 'bg-[#f0f7f4]' : 'hover:bg-[#fafbfd]'}`}><span className="grid size-9 place-items-center rounded-full bg-[#e7f0f6] text-[9px] font-semibold text-[#416e8b]">{record.name.split(' ').map((part) => part[0]).join('')}</span><span className="min-w-0 flex-1"><strong className="block truncate text-[9px] text-[#46535a]">{record.name}</strong><small className="mt-1 block text-[8px] text-[#8d989e]">{record.id} · {record.age} · {record.gender}</small></span><ArrowRight size={13} className="text-[#859198]" /></button>)}</div>
              {filteredRecords.length === 0 && <p className="p-8 text-center text-[9px] text-[#89949a]">No patients found.</p>}
            </section>
            {selectedPatient && (
              <section className="space-y-3">
                <div className="rounded-xl border border-[#e6ebef] bg-white p-4 shadow-sm">
                  <div className="flex items-start gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#16865b] to-[#126bd1] text-[11px] font-bold text-white">{selectedPatient.name.split(' ').map((part) => part[0]).join('')}</span><div className="min-w-0 flex-1"><span className="text-[8px] font-semibold uppercase tracking-wide text-[#359172]">{selectedPatient.id}</span><h2 className="mb-0 mt-1 text-[14px] font-bold text-[#354148]">{selectedPatient.name}</h2><p className="mb-0 mt-1 text-[9px] text-[#7e8a91]">{selectedPatient.age} years · {selectedPatient.gender} · {selectedPatient.bloodGroup}</p></div><button onClick={() => setModal({ kind: 'note' })} className="flex items-center gap-1 rounded-md bg-[#16865b] px-2.5 py-2 text-[8px] font-semibold text-white hover:bg-[#126c49]"><Plus size={11} />Note</button></div>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#edf0f2] pt-3 text-[8px]"><p className="m-0"><span className="text-[#9aa3a8]">Phone</span><strong className="mt-1 block text-[#59666d]">{selectedPatient.phone}</strong></p><p className="m-0"><span className="text-[#9aa3a8]">Email</span><strong className="mt-1 block truncate text-[#59666d]">{selectedPatient.email}</strong></p><p className="m-0"><span className="text-[#9aa3a8]">Diagnosis</span><strong className="mt-1 block text-[#59666d]">{selectedPatient.diagnosis}</strong></p><p className="m-0"><span className="text-[#9aa3a8]">Allergies</span><strong className="mt-1 block text-[#59666d]">{selectedPatient.allergies.join(', ') || 'None recorded'}</strong></p></div>
                </div>
                <div className="rounded-xl border border-[#e6ebef] bg-white p-4 shadow-sm"><h3 className="m-0 flex items-center gap-2 text-[10px] font-semibold text-[#435057]"><ClipboardList size={13} className="text-[#258764]" />Medical history</h3><div className="mt-3 space-y-3 border-l border-[#d6e7df] pl-3">{selectedPatient.history.map((entry, index) => <p key={`${selectedPatient.id}-${index}`} className="relative m-0 text-[8px] text-[#64727a]"><span className="absolute -left-[17px] top-0.5 size-2 rounded-full border border-white bg-[#2b9c73]" />{entry}<small className="mt-1 block text-[#9aa4aa]">{index === 0 ? 'Most recent' : 'Previous visit'}</small></p>)}</div></div>
                <div className="rounded-xl border border-[#e6ebef] bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h3 className="m-0 flex items-center gap-2 text-[10px] font-semibold text-[#435057]"><HeartPulse size={13} className="text-[#258764]" />Latest vitals</h3><button onClick={() => setModal({ kind: 'vitals' })} className="text-[8px] font-semibold text-[#287eba]">Add vitals</button></div><VitalsGrid vitals={selectedPatient.vitals[0]} /></div>
              </section>
            )}
          </div>
        )}

        {activePage === 'Clinical Notes' && (
          <div className="grid gap-4 xl:grid-cols-[1fr_auto]">
            <section className="overflow-hidden rounded-xl border border-[#e6ebef] bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-[#edf0f2] p-4"><div><h2 className="m-0 text-[12px] font-semibold text-[#354148]">Clinical notes</h2><p className="mb-0 mt-1 text-[8px] text-[#89949a]">Diagnoses and treatment history</p></div><button onClick={() => setModal({ kind: 'note' })} className="flex items-center gap-1 rounded-md bg-[#16865b] px-3 py-2 text-[8px] font-semibold text-white hover:bg-[#126c49]"><Plus size={11} />Add Note</button></div>
              <div className="divide-y divide-[#edf0f2]">{records.flatMap((record) => record.history.map((note, index) => <article key={`${record.id}-${index}`} className="px-4 py-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-[9px] text-[#46535a]">{record.name}</strong><span className="text-[8px] text-[#98a2a8]">{index === 0 ? 'Recent' : 'Previous visit'} · {record.id}</span></div><p className="mb-0 mt-1.5 text-[9px] text-[#69777e]">{note}</p></article>))}</div>
            </section>
            <aside className="h-fit rounded-xl border border-[#e6ebef] bg-white p-4 shadow-sm"><h3 className="m-0 text-[10px] font-semibold text-[#435057]">Current diagnosis</h3><select value={selectedPatientId} onChange={(event) => setSelectedPatientId(event.target.value)} className="mt-3 h-8 w-full rounded-md border border-[#e1e6e9] bg-white px-2 text-[8px] text-[#59666d]">{records.map((record) => <option key={record.id} value={record.id}>{record.name}</option>)}</select><p className="mb-0 mt-3 max-w-[220px] text-[10px] font-medium leading-relaxed text-[#536169]">{selectedPatient?.diagnosis}</p><p className="mb-0 mt-2 max-w-[220px] text-[8px] leading-relaxed text-[#89949a]">{selectedPatient?.treatment}</p></aside>
          </div>
        )}

        {activePage === 'Vitals Monitor' && (
          <section className="overflow-hidden rounded-xl border border-[#e6ebef] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0f2] p-4"><div><h2 className="m-0 text-[12px] font-semibold text-[#354148]">Vitals Monitor</h2><p className="mb-0 mt-1 text-[8px] text-[#89949a]">Latest recorded patient observations</p></div><button onClick={() => setModal({ kind: 'vitals' })} className="flex items-center gap-1 rounded-md bg-[#16865b] px-3 py-2 text-[8px] font-semibold text-white hover:bg-[#126c49]"><Plus size={11} />Record Vitals</button></div>
            <div className="space-y-3 p-4">{records.map((record) => <article key={record.id} className="rounded-lg border border-[#edf0f2] p-3"><div className="mb-3 flex items-center justify-between gap-2"><div><strong className="text-[9px] text-[#46535a]">{record.name}</strong><span className="ml-2 text-[8px] text-[#98a2a8]">{record.id}</span></div><span className="text-[8px] text-[#89949a]">{record.vitals[0]?.date}</span></div><VitalsGrid vitals={record.vitals[0]} /></article>)}</div>
          </section>
        )}

        {activePage === 'Reports' && (
          <section className="overflow-hidden rounded-xl border border-[#e6ebef] bg-white shadow-sm">
            <div className="border-b border-[#edf0f2] p-4"><h2 className="m-0 text-[12px] font-semibold text-[#354148]">Patient medical reports</h2><p className="mb-0 mt-1 text-[8px] text-[#89949a]">Diagnosis, care plan and latest observations</p></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[700px] border-collapse text-left"><thead><tr className="bg-[#f7f9fa] text-[8px] uppercase tracking-wide text-[#879198]"><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Diagnosis</th><th className="px-4 py-3">Treatment plan</th><th className="px-4 py-3">Latest vitals</th><th className="px-4 py-3">Report</th></tr></thead><tbody>{records.map((record) => <tr key={record.id} className="border-t border-[#edf0f2] text-[8px]"><td className="px-4 py-3 font-semibold text-[#46535a]">{record.name}<span className="mt-1 block font-normal text-[#9aa3a8]">{record.id}</span></td><td className="px-4 py-3 text-[#66737b]">{record.diagnosis}</td><td className="max-w-[260px] px-4 py-3 text-[#66737b]">{record.treatment}</td><td className="px-4 py-3 text-[#66737b]">{record.vitals[0]?.bloodPressure} · {record.vitals[0]?.heartRate}</td><td className="px-4 py-3"><button onClick={() => { setSelectedPatientId(record.id); setActivePage('Patients') }} className="rounded border border-[#d9e3e8] px-2 py-1.5 text-[#3179ac] hover:bg-[#f2f8fc]">View</button></td></tr>)}</tbody></table></div>
          </section>
        )}

        {activePage === 'Appointments' && (
          <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{upcomingVisits.map((visit) => <article key={visit.patient} className="rounded-xl border border-[#e6ebef] bg-white p-4 shadow-sm"><div className="flex items-start justify-between"><span className="grid size-9 place-items-center rounded-lg bg-[#eaf1ff] text-[#3879d8]"><CalendarCheck size={16} /></span><span className="rounded-full bg-[#eaf5ed] px-2 py-1 text-[8px] text-[#388456]">{visit.status}</span></div><h2 className="mb-0 mt-3 text-[10px] font-semibold text-[#3d4a51]">{visit.patient}</h2><p className="mb-0 mt-1 text-[8px] text-[#849097]">{visit.reason}</p><p className="mb-0 mt-3 flex items-center gap-1.5 text-[8px] text-[#69777e]"><CalendarDays size={11} />{visit.date}<Clock3 size={11} className="ml-2" />{visit.time}</p></article>)}</section>
        )}

        {activePage === 'Doctor Chat' && (
          <section className="mx-auto flex min-h-[380px] max-w-2xl flex-col overflow-hidden rounded-xl border border-[#e6ebef] bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-[#edf0f2] p-4"><span className="grid size-9 place-items-center rounded-full bg-[#e7f0f6] text-[9px] font-semibold text-[#416e8b]">SR</span><div><strong className="block text-[10px] text-[#46535a]">Sophia Rodriguez</strong><span className="text-[8px] text-[#38a474]">Patient · online</span></div></div>
            <div className="flex flex-1 flex-col gap-3 p-4">{messages.map((message, index) => <div key={`${message.sender}-${index}`} className={`max-w-[82%] rounded-lg px-3 py-2 ${message.sender.startsWith('Dr.') ? 'ml-auto bg-[#e9f4ef] text-[#405a4c]' : 'bg-[#f2f4f7] text-[#58656c]'}`}><span className="block text-[8px] font-semibold">{message.sender}</span><p className="mb-1 mt-1 text-[9px] leading-relaxed">{message.message}</p><span className="text-[7px] opacity-60">{message.time}</span></div>)}</div>
            <form onSubmit={(event) => { event.preventDefault(); if (!chatText.trim()) return; setMessages((current) => [...current, { sender: 'Dr. John Doe', message: chatText.trim(), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]); setChatText('') }} className="flex gap-2 border-t border-[#edf0f2] p-3"><input value={chatText} onChange={(event) => setChatText(event.target.value)} className="h-9 min-w-0 flex-1 rounded-md border border-[#e1e6e9] px-3 text-[9px] outline-none focus:border-[#80aef5]" placeholder="Write a secure message..." /><button className="rounded-md bg-[#3478f6] px-3 text-[9px] font-semibold text-white hover:bg-[#2865d8]">Send</button></form>
          </section>
        )}

        {activePage === 'Telemedicine' && (
          <section className="mx-auto max-w-2xl rounded-xl border border-[#e6ebef] bg-white p-5 shadow-sm sm:p-7">
            <span className="grid size-12 place-items-center rounded-xl bg-[#e9f5ef] text-[#17865c]"><Video size={22} /></span>
            <h2 className="mb-0 mt-4 text-[14px] font-semibold text-[#344149]">{consultingPatient ? 'Consultation in progress' : 'Telemedicine'}</h2>
            <p className="mb-0 mt-2 text-[9px] text-[#7e8b92]">{consultingPatient ? `Connected with ${records.find((record) => record.id === consultingPatient)?.name ?? selectedPatient?.name}` : 'Start a secure virtual consultation with a patient.'}</p>
            <div className="mt-4 flex flex-wrap gap-2"><select value={consultingPatient || selectedPatientId} onChange={(event) => setConsultingPatient(event.target.value)} className="h-9 rounded-md border border-[#e1e6e9] bg-white px-2 text-[9px] text-[#59666d]">{records.map((record) => <option key={record.id} value={record.id}>{record.name}</option>)}</select><button onClick={() => { setConsultingPatient(consultingPatient ? '' : selectedPatientId); showNotice(consultingPatient ? 'Consultation ended.' : 'Consultation started.') }} className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-[9px] font-semibold text-white ${consultingPatient ? 'bg-[#c84f54] hover:bg-[#b33f44]' : 'bg-[#16865b] hover:bg-[#126c49]'}`}><Video size={12} />{consultingPatient ? 'End consultation' : 'Start consultation'}</button></div>
          </section>
        )}

        {activePage === 'Settings' && (
          <section className="max-w-2xl divide-y divide-[#edf0f2] rounded-xl border border-[#e6ebef] bg-white px-4 shadow-sm">
            <div className="py-4"><h2 className="m-0 text-[12px] font-semibold text-[#354148]">Clinical workspace settings</h2><p className="mb-0 mt-1 text-[8px] text-[#89949a]">Manage patient care reminders and report sharing preferences.</p></div>
            {[
              ['visitReminders', 'Appointment reminders', 'Receive reminders before upcoming visits.'],
              ['criticalVitals', 'Critical vitals alerts', 'Highlight readings outside the expected range.'],
              ['shareReports', 'Allow secure report sharing', 'Enable sharing reports with patients through the portal.'],
            ].map(([key, label, description]) => <label key={key} className="flex cursor-pointer items-center justify-between gap-4 py-4"><span><strong className="block text-[9px] font-semibold text-[#46535a]">{label}</strong><small className="mt-1 block text-[8px] text-[#879198]">{description}</small></span><input type="checkbox" checked={settings[key as keyof typeof settings]} onChange={(event) => setSettings((current) => ({ ...current, [key]: event.target.checked }))} className="size-4 accent-[#16865b]" /></label>)}
          </section>
        )}
      </main>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a2830]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setModal(null) }}>
          {modal.kind === 'note' && (
            <form onSubmit={appendNote} className="w-full max-w-md rounded-xl border border-[#e3e9ec] bg-white p-5 shadow-2xl">
              <div className="mb-4 flex items-start justify-between"><div><h2 className="m-0 text-sm font-bold text-[#344149]">Add clinical note</h2><p className="mb-0 mt-1 text-[8px] text-[#89949a]">Add a diagnosis, treatment or observation to the patient history.</p></div><button type="button" onClick={() => setModal(null)} className="grid size-8 place-items-center rounded-md text-[#758188] hover:bg-[#f2f5f6]" aria-label="Close"><X size={15} /></button></div>
              <label className="grid gap-1 text-[8px] font-medium text-[#68757d]">Patient<select name="patientId" value={selectedPatientId} onChange={(event) => setSelectedPatientId(event.target.value)} className="h-9 rounded-md border border-[#e1e6e9] bg-white px-2 text-[9px]">{records.map((record) => <option key={record.id} value={record.id}>{record.name} · {record.id}</option>)}</select></label>
              <label className="mt-3 grid gap-1 text-[8px] font-medium text-[#68757d]">Clinical note<textarea required name="note" rows={4} className="resize-y rounded-md border border-[#e1e6e9] p-3 text-[9px] outline-none focus:border-[#80aef5]" placeholder="Enter diagnosis, treatment plan or clinical observation..." /></label>
              <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="rounded-md border border-[#e1e6e9] px-3 py-2 text-[9px] text-[#68757d]">Cancel</button><button type="submit" className="flex items-center gap-1 rounded-md bg-[#16865b] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#126c49]"><Check size={12} />Save Note</button></div>
            </form>
          )}
          {modal.kind === 'vitals' && (
            <form onSubmit={addVitals} className="w-full max-w-md rounded-xl border border-[#e3e9ec] bg-white p-5 shadow-2xl">
              <div className="mb-4 flex items-start justify-between"><div><h2 className="m-0 text-sm font-bold text-[#344149]">Record patient vitals</h2><p className="mb-0 mt-1 text-[8px] text-[#89949a]">Add current observations to the patient record.</p></div><button type="button" onClick={() => setModal(null)} className="grid size-8 place-items-center rounded-md text-[#758188] hover:bg-[#f2f5f6]" aria-label="Close"><X size={15} /></button></div>
              <label className="grid gap-1 text-[8px] font-medium text-[#68757d]">Patient<select name="patientId" value={selectedPatientId} onChange={(event) => setSelectedPatientId(event.target.value)} className="h-9 rounded-md border border-[#e1e6e9] bg-white px-2 text-[9px]">{records.map((record) => <option key={record.id} value={record.id}>{record.name} · {record.id}</option>)}</select></label>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="grid gap-1 text-[8px] font-medium text-[#68757d]">Blood pressure<input required name="bloodPressure" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[9px]" placeholder="120/80" /></label>
                <label className="grid gap-1 text-[8px] font-medium text-[#68757d]">Heart rate (bpm)<input required name="heartRate" type="number" min="1" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[9px]" placeholder="72" /></label>
                <label className="grid gap-1 text-[8px] font-medium text-[#68757d]">Temperature (°C)<input required name="temperature" type="number" step="0.1" min="25" max="45" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[9px]" placeholder="36.8" /></label>
                <label className="grid gap-1 text-[8px] font-medium text-[#68757d]">Oxygen saturation (%)<input required name="oxygen" type="number" min="50" max="100" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[9px]" placeholder="98" /></label>
              </div>
              <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="rounded-md border border-[#e1e6e9] px-3 py-2 text-[9px] text-[#68757d]">Cancel</button><button type="submit" className="flex items-center gap-1 rounded-md bg-[#16865b] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#126c49]"><Check size={12} />Save Vitals</button></div>
            </form>
          )}
          {modal.kind === 'prescription' && (
            <form onSubmit={addPrescription} className="w-full max-w-md rounded-xl border border-[#e3e9ec] bg-white p-5 shadow-2xl">
              <div className="mb-4 flex items-start justify-between"><div><h2 className="m-0 text-sm font-bold text-[#344149]">Write prescription</h2><p className="mb-0 mt-1 text-[8px] text-[#89949a]">Add medication to the patient treatment record.</p></div><button type="button" onClick={() => setModal(null)} className="grid size-8 place-items-center rounded-md text-[#758188] hover:bg-[#f2f5f6]" aria-label="Close"><X size={15} /></button></div>
              <label className="grid gap-1 text-[8px] font-medium text-[#68757d]">Patient<select name="patientId" value={selectedPatientId} onChange={(event) => setSelectedPatientId(event.target.value)} className="h-9 rounded-md border border-[#e1e6e9] bg-white px-2 text-[9px]">{records.map((record) => <option key={record.id} value={record.id}>{record.name} · {record.id}</option>)}</select></label>
              <div className="mt-3 grid grid-cols-2 gap-3"><label className="grid gap-1 text-[8px] font-medium text-[#68757d]">Medicine<input required name="medicine" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[9px]" placeholder="Exact catalog name" /></label><label className="grid gap-1 text-[8px] font-medium text-[#68757d]">Dose<input required name="dose" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[9px]" placeholder="e.g. 10 mg" /></label></div>
              <label className="mt-3 grid gap-1 text-[8px] font-medium text-[#68757d]">Quantity<input required name="quantity" type="number" min="1" defaultValue="1" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[9px]" /></label>
              <label className="mt-3 grid gap-1 text-[8px] font-medium text-[#68757d]">Instructions<input required name="instructions" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[9px]" placeholder="e.g. once daily after food" /></label>
              <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="rounded-md border border-[#e1e6e9] px-3 py-2 text-[9px] text-[#68757d]">Cancel</button><button type="submit" className="flex items-center gap-1 rounded-md bg-[#16865b] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#126c49]"><Pill size={12} />Save Prescription</button></div>
            </form>
          )}
        </div>
      )}

      {notice && <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-[calc(100vw-40px)] items-center gap-2 rounded-lg bg-[#245f47] px-4 py-3 text-[9px] font-medium text-white shadow-xl">{notice}</div>}
    </div>
  )
}

function VitalsGrid({ vitals }: { vitals: VitalEntry | undefined }) {
  if (!vitals) return <p className="mb-0 mt-3 text-[8px] text-[#89949a]">No vitals recorded.</p>
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
      {[
        ['Blood pressure', vitals.bloodPressure],
        ['Heart rate', vitals.heartRate],
        ['Temperature', vitals.temperature],
        ['Oxygen', vitals.oxygen],
      ].map(([label, value]) => <div key={label} className="rounded-md bg-[#f6f8f9] px-2.5 py-2"><span className="block text-[7px] text-[#89949a]">{label}</span><strong className="mt-1 block text-[9px] font-semibold text-[#46535a]">{value}</strong></div>)}
    </div>
  )
}

export default MedicalRecordsDashboard
