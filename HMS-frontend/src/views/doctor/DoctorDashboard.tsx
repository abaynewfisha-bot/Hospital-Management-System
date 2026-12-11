import { useEffect, useState } from 'react'
import type { Appointment as ApiAppointment } from '../../models/appointment'
import type { Patient as ApiPatient } from '../../models/patient'
import { appointmentService } from '../../services/appointmentService'
import { medicalRecordService } from '../../services/medicalRecordService'
import { patientService } from '../../services/patientService'
import { pharmacyService } from '../../services/pharmacyService'
import { isLocalDemoMode } from '../../services/api'
import {
  Activity,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Eye,
  FileText,
  HeartPulse,
  Home,
  Menu,
  MessageSquare,
  Pill,
  Search,
  Settings,
  UserRound,
  Users,
  X,
} from 'lucide-react'

type DoctorPage = 'Overview' | 'Appointments' | 'Patients' | 'Medical Records' | 'Prescriptions' | 'Settings'
type AppointmentStatus = 'Confirmed' | 'Waiting' | 'Completed'
type Appointment = {
  id: string
  recordId?: number
  patientId: string
  recordPatientId?: number
  patient: string
  visit: string
  time: string
  status: AppointmentStatus
}

const initialAppointments: Appointment[] = [
  { id: 'APT-2408', patientId: 'PT-48210', patient: 'Evelyn Cooper', visit: 'Follow-up visit', time: '09:00 AM', status: 'Confirmed' },
  { id: 'APT-2409', patientId: 'PT-48172', patient: 'Liam Anderson', visit: 'Cardiology review', time: '09:30 AM', status: 'Waiting' },
  { id: 'APT-2410', patientId: 'PT-47905', patient: 'Amelia Brooks', visit: 'Consultation', time: '10:15 AM', status: 'Confirmed' },
  { id: 'APT-2411', patientId: 'PT-47763', patient: 'Mason Reed', visit: 'ECG follow-up', time: '11:00 AM', status: 'Confirmed' },
  { id: 'APT-2412', patientId: 'PT-47688', patient: 'Charlotte Diaz', visit: 'Medication review', time: '11:45 AM', status: 'Completed' },
]

const initialPatients = [
  { id: 'PT-48210', name: 'Evelyn Cooper', age: 48, condition: 'Hypertension', lastVisit: 'Today' },
  { id: 'PT-48172', name: 'Liam Anderson', age: 62, condition: 'Arrhythmia', lastVisit: 'Today' },
  { id: 'PT-47905', name: 'Amelia Brooks', age: 35, condition: 'Chest discomfort', lastVisit: 'Nov 28, 2026' },
  { id: 'PT-47763', name: 'Mason Reed', age: 54, condition: 'Coronary artery disease', lastVisit: 'Nov 26, 2026' },
  { id: 'PT-47688', name: 'Charlotte Diaz', age: 42, condition: 'High cholesterol', lastVisit: 'Nov 21, 2026' },
]

const initialPrescriptions = [
  { id: 'RX-9105', patient: 'Evelyn Cooper', medicine: 'Amlodipine 5mg', date: 'Today', status: 'Active' },
  { id: 'RX-9102', patient: 'Liam Anderson', medicine: 'Metoprolol 25mg', date: 'Dec 02, 2026', status: 'Active' },
  { id: 'RX-9098', patient: 'Mason Reed', medicine: 'Atorvastatin 20mg', date: 'Nov 26, 2026', status: 'Renewal due' },
]

const weeklyActivity = [
  { day: 'Mon', height: 'h-[46%]' },
  { day: 'Tue', height: 'h-[68%]' },
  { day: 'Wed', height: 'h-[55%]' },
  { day: 'Thu', height: 'h-[84%]' },
  { day: 'Fri', height: 'h-[72%]' },
  { day: 'Sat', height: 'h-[38%]' },
  { day: 'Sun', height: 'h-[28%]' },
]

const doctorNavigation = [
  { label: 'Overview' as const, icon: Home },
  { label: 'Appointments' as const, icon: CalendarDays },
  { label: 'Patients' as const, icon: Users },
  { label: 'Medical Records' as const, icon: FileText },
  { label: 'Prescriptions' as const, icon: Pill },
  { label: 'Settings' as const, icon: Settings },
]

function DoctorDashboard({ onBack, onLogout }: { onBack: () => void; onLogout?: () => void }) {
  const [activePage, setActivePage] = useState<DoctorPage>('Overview')
  const [appointments, setAppointments] = useState(isLocalDemoMode ? initialAppointments : [])
  const [patients, setPatients] = useState(isLocalDemoMode ? initialPatients : [])
  const [prescriptions, setPrescriptions] = useState(isLocalDemoMode ? initialPrescriptions : [])
  const [search, setSearch] = useState('')
  const [availability, setAvailability] = useState(true)
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [selectedPatientId, setSelectedPatientId] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [apiError, setApiError] = useState('')

  function toAppointment(row: ApiAppointment): Appointment {
    const status = row.status === 'completed' ? 'Completed'
      : row.status === 'waiting' || row.status === 'in_progress' ? 'Waiting'
        : 'Confirmed'
    return {
      id: row.appointmentNumber,
      recordId: row.id,
      patientId: row.patientNumber ?? String(row.patientId),
      recordPatientId: row.patientId,
      patient: `${row.patientFirstName ?? ''} ${row.patientLastName ?? ''}`.trim(),
      visit: row.visitType,
      time: new Date(row.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status,
    }
  }

  useEffect(() => {
    Promise.all([
      appointmentService.list({ limit: 100 }),
      patientService.list({ limit: 100 }),
      medicalRecordService.list({ limit: 100 }),
      pharmacyService.prescriptions({ limit: 100 }),
    ]).then(([appointmentRows, patientRows, records, prescriptionRows]) => {
      setAppointments(appointmentRows.map(toAppointment))
      const diagnosisByPatient = new Map<number, string>()
      for (const record of records) {
        if (!diagnosisByPatient.has(record.patientId)) diagnosisByPatient.set(record.patientId, record.diagnosis)
      }
      setPatients(patientRows.map((patient: ApiPatient) => ({
        id: patient.patientNumber,
        recordId: patient.id,
        name: `${patient.firstName} ${patient.lastName}`.trim(),
        age: patient.dateOfBirth ? Math.max(0, new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()) : 0,
        condition: diagnosisByPatient.get(patient.id) ?? 'No diagnosis on file',
        lastVisit: 'Recent',
      })))
      setPrescriptions(prescriptionRows.map((prescription) => ({
        id: prescription.prescriptionNumber,
        patient: `${prescription.patientFirstName ?? ''} ${prescription.patientLastName ?? ''}`.trim(),
        medicine: `${prescription.medicineCount ?? 0} medicines`,
        date: new Date(prescription.prescribedAt).toLocaleDateString(),
        status: prescription.status === 'dispensed' ? 'Active' : 'Renewal due',
      })))
      setApiError('')
    }).catch((error: unknown) => {
      setApiError(error instanceof Error ? error.message : 'Could not load clinical records.')
    })
  }, [])

  const filteredAppointments = appointments.filter((appointment) =>
    `${appointment.id} ${appointment.patientId} ${appointment.patient} ${appointment.visit}`.toLowerCase().includes(search.toLowerCase()))
  const filteredPatients = patients.filter((patient) =>
    `${patient.id} ${patient.name} ${patient.condition}`.toLowerCase().includes(search.toLowerCase()))
  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId)
  const pageDescriptions: Record<DoctorPage, string> = {
    Overview: 'Your daily clinical activity at a glance.',
    Appointments: 'Review today’s schedule and patient visits.',
    Patients: 'Quick access to patients under your care.',
    'Medical Records': 'Recent patient notes and clinical updates.',
    Prescriptions: 'Review active prescriptions and renewal requests.',
    Settings: 'Manage your profile and clinical availability.',
  }

  async function updateAppointmentStatus(id: string, status: AppointmentStatus) {
    const appointment = appointments.find((row) => row.id === id)
    if (!appointment?.recordId) return
    try {
      await appointmentService.changeStatus(appointment.recordId, status === 'Completed' ? 'completed' : status === 'Waiting' ? 'waiting' : 'confirmed')
      setAppointments((current) => current.map((row) => row.id === id ? { ...row, status } : row))
      setApiError('')
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not update appointment.')
    }
  }

  function appointmentsTable() {
    return (
      <section className="overflow-hidden rounded-xl border border-[#e7edf4] bg-white shadow-sm" aria-labelledby="appointments-list-title">
        <div className="flex items-center justify-between gap-3 border-b border-[#edf1f5] px-4 py-3.5">
          <div><h2 id="appointments-list-title" className="mb-0 text-[13px] font-bold text-[#2b3a4e]">Today&apos;s appointments</h2><p className="mb-0 mt-1 text-[9px] text-[#91a0b0]">{filteredAppointments.length} scheduled visits</p></div>
          <span className="flex items-center gap-1.5 rounded-lg bg-[#edf4ff] px-2.5 py-1.5 text-[8px] font-semibold text-[#2868f0]"><CalendarDays size={11} />Dec 04, 2026</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead><tr className="bg-[#f8fafc] text-[8px] font-semibold uppercase tracking-wide text-[#93a0af]"><th className="px-4 py-2.5">Time</th><th className="px-3 py-2.5">Patient</th><th className="px-3 py-2.5">Visit type</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5 text-right">Action</th></tr></thead>
            <tbody>
              {filteredAppointments.map((appointment) => (
                <tr key={appointment.id} className="border-t border-[#eff3f7] hover:bg-[#fbfcfe]">
                  <td className="px-4 py-3 text-[9px] font-semibold text-[#536982]">{appointment.time}</td>
                  <td className="px-3 py-3"><button onClick={() => setSelectedPatientId(appointment.patientId)} className="text-left text-[9px] font-semibold text-[#39495d] hover:text-[#2868f0]">{appointment.patient}<span className="mt-0.5 block text-[8px] font-normal text-[#96a2b0]">{appointment.patientId}</span></button></td>
                  <td className="px-3 py-3 text-[9px] text-[#68798d]">{appointment.visit}</td>
                  <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-[8px] font-semibold ${appointment.status === 'Confirmed' ? 'bg-[#eaf2ff] text-[#3370d9]' : appointment.status === 'Waiting' ? 'bg-[#fff4e6] text-[#b77a20]' : 'bg-[#e9f8ef] text-[#238b56]'}`}>{appointment.status}</span></td>
                  <td className="px-3 py-3"><div className="flex justify-end gap-1.5"><button onClick={() => setSelectedAppointment(appointment)} className="grid size-7 place-items-center rounded-md text-[#71839a] hover:bg-[#edf4ff] hover:text-[#2868f0]" aria-label={`View ${appointment.patient} appointment`} title="View appointment"><Eye size={13} /></button>{appointment.status !== 'Completed' && <button onClick={() => updateAppointmentStatus(appointment.id, 'Completed')} className="rounded-md border border-[#dce9e1] px-2 py-1 text-[8px] font-medium text-[#168451] hover:bg-[#f0f8f3]">Complete</button>}</div></td>
                </tr>
              ))}
              {filteredAppointments.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-[10px] text-[#8291a3]">No appointments match your search.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    )
  }

  function patientsTable() {
    return (
      <section className="overflow-hidden rounded-xl border border-[#e7edf4] bg-white shadow-sm" aria-labelledby="patient-list-title">
        <div className="border-b border-[#edf1f5] px-4 py-3.5"><h2 id="patient-list-title" className="mb-0 text-[13px] font-bold text-[#2b3a4e]">Patients under my care</h2><p className="mb-0 mt-1 text-[9px] text-[#91a0b0]">{filteredPatients.length} patient records</p></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[650px] border-collapse text-left"><thead><tr className="bg-[#f8fafc] text-[8px] font-semibold uppercase tracking-wide text-[#93a0af]"><th className="px-4 py-2.5">Patient</th><th className="px-3 py-2.5">Age</th><th className="px-3 py-2.5">Primary condition</th><th className="px-3 py-2.5">Last visit</th><th className="px-3 py-2.5 text-right">Details</th></tr></thead><tbody>
          {filteredPatients.map((patient) => <tr key={patient.id} className="border-t border-[#eff3f7] hover:bg-[#fbfcfe]"><td className="px-4 py-3"><strong className="block text-[9px] font-semibold text-[#39495d]">{patient.name}</strong><span className="mt-0.5 block text-[8px] text-[#96a2b0]">{patient.id}</span></td><td className="px-3 py-3 text-[9px] text-[#68798d]">{patient.age}</td><td className="px-3 py-3 text-[9px] text-[#68798d]">{patient.condition}</td><td className="px-3 py-3 text-[9px] text-[#68798d]">{patient.lastVisit}</td><td className="px-3 py-3 text-right"><button onClick={() => setSelectedPatientId(patient.id)} className="rounded-md border border-[#dce9e1] px-2.5 py-1.5 text-[8px] font-medium text-[#2868f0] hover:bg-[#f0f6ff]">View</button></td></tr>)}
          {filteredPatients.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-[10px] text-[#8291a3]">No patients match your search.</td></tr>}
        </tbody></table></div>
      </section>
    )
  }

  return (
    <div className="min-h-screen min-w-[360px] bg-[#f4f7fb] font-sans text-[#263548]">
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-3 border-b border-[#e7edf4] bg-white px-3 shadow-sm sm:px-5">
        <button onClick={() => setSidebarOpen((open) => !open)} className="grid size-8 shrink-0 place-items-center rounded-lg text-[#63748a] hover:bg-[#f1f5f9] sm:hidden" aria-label="Toggle sidebar"><Menu size={18} /></button>
        <div className="flex shrink-0 items-center gap-2 text-sm font-bold text-[#2868f0]"><span className="grid size-8 place-items-center rounded-lg bg-[#2868f0] text-white"><HeartPulse size={17} /></span><span className="hidden sm:inline">AstroCare</span></div>
        <label className="ml-auto flex h-9 min-w-0 max-w-[410px] flex-1 items-center gap-2 rounded-lg border border-[#e7edf3] bg-[#f8fafc] px-3 text-[#8997a8] sm:ml-4"><Search size={14} /><span className="sr-only">Search patients and appointments</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search patients and appointments..." className="min-w-0 flex-1 bg-transparent text-[10px] text-[#36465a] outline-none placeholder:text-[#9aa7b6] sm:text-[11px]" /></label>
        <div className="relative">
          <button onClick={() => { setNotificationsOpen((open) => !open); setProfileOpen(false) }} className="relative grid size-9 place-items-center rounded-lg text-[#728197] hover:bg-[#f1f5f9]" aria-label="Notifications"><Bell size={16} /><span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#ef5965]" /></button>
          {notificationsOpen && <div className="absolute right-0 top-11 z-40 w-56 rounded-xl border border-[#e5ebf2] bg-white p-3 shadow-xl"><strong className="text-[10px] text-[#34455a]">Notifications</strong><p className="mb-0 mt-2 text-[9px] leading-relaxed text-[#7d8b9b]">You have {appointments.filter((appointment) => appointment.status === 'Waiting').length} patients waiting and 2 lab results to review.</p></div>}
        </div>
        <div className="relative">
          <button onClick={() => { setProfileOpen((open) => !open); setNotificationsOpen(false) }} className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-[#f5f7fa]" aria-label="Open profile menu"><span className="grid size-8 place-items-center rounded-full bg-[#2868f0] text-[9px] font-bold text-white">OB</span><span className="hidden text-left sm:block"><strong className="block text-[9px] font-semibold text-[#35465a]">Olivia Bennett</strong><small className="block text-[8px] text-[#8a98a8]">Cardiologist</small></span><ChevronDown size={12} className="hidden text-[#8a98a8] sm:block" /></button>
          {profileOpen && <div className="absolute right-0 top-11 z-40 w-40 rounded-xl border border-[#e5ebf2] bg-white p-1.5 shadow-xl"><button onClick={() => setActivePage('Settings')} className="w-full rounded-lg px-2.5 py-2 text-left text-[9px] text-[#56677d] hover:bg-[#f4f7fb]">Profile settings</button><button onClick={onLogout ?? onBack} className="w-full rounded-lg px-2.5 py-2 text-left text-[9px] text-[#56677d] hover:bg-red-50 hover:text-red-600">Sign out</button></div>}
        </div>
      </header>

      <aside className={`fixed bottom-0 left-0 top-16 z-40 flex w-[210px] flex-col border-r border-[#e7edf4] bg-white px-3 py-4 shadow-sm transition-transform sm:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <p className="mb-2 px-2 text-[8px] font-bold uppercase tracking-[1.2px] text-[#9aa7b6]">Doctor workspace</p>
        <nav className="flex flex-col gap-1" aria-label="Doctor navigation">
          {doctorNavigation.map(({ label, icon: Icon }) => <button key={label} onClick={() => { setActivePage(label); setSidebarOpen(false) }} aria-current={activePage === label ? 'page' : undefined} className={`flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-left text-[10px] transition ${activePage === label ? 'bg-[#edf4ff] font-semibold text-[#2868f0]' : 'font-medium text-[#748297] hover:bg-[#f4f7fb] hover:text-[#2868f0]'}`}><Icon size={15} />{label}</button>)}
        </nav>
        <div className="mt-auto rounded-xl bg-[#f4f8ff] p-3"><div className="flex items-center gap-2 text-[9px] font-semibold text-[#3971c9]"><Activity size={13} />On-call status</div><p className="mb-2 mt-1 text-[8px] leading-relaxed text-[#8293a9]">Your availability for new appointments.</p><button onClick={() => setAvailability((current) => !current)} className={`w-full rounded-md px-2 py-1.5 text-[8px] font-semibold ${availability ? 'bg-[#e5f6ec] text-[#238b56]' : 'bg-[#fff1e5] text-[#b36f1c]'}`}>{availability ? 'Available' : 'Unavailable'}</button></div>
      </aside>
      {sidebarOpen && <button className="fixed inset-0 z-30 bg-slate-900/20 sm:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar overlay" />}

      <main className="min-h-screen pt-16 sm:ml-[210px]">
        <div className="mx-auto max-w-[1500px] px-3 py-5 sm:px-5 lg:px-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><span className="text-[9px] font-semibold uppercase tracking-[1.25px] text-[#8795a7]">Doctor workspace</span><h1 className="mb-0 mt-1 text-[23px] font-bold tracking-tight text-[#233248]">{activePage === 'Overview' ? 'Dashboard Overview' : activePage}</h1><p className="mb-0 mt-1 text-[10px] text-[#8997a8] sm:text-[11px]">{pageDescriptions[activePage]}</p>{apiError && <p role="alert" className="mb-0 mt-2 text-[9px] text-rose-600">{apiError}</p>}</div>
            <span className="flex h-9 items-center gap-2 rounded-lg border border-[#e4eaf1] bg-white px-3 text-[9px] font-medium text-[#68798d]"><CalendarDays size={13} className="text-[#4383f5]" />Friday, Dec 04, 2026</span>
          </div>

          {activePage === 'Overview' && (
            <>
              <section className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Doctor statistics">
                {[
                  { label: 'Appointments today', value: appointments.length, note: '2 visits remaining', icon: CalendarDays, tone: 'bg-[#edf4ff] text-[#2868f0]' },
                  { label: 'Patients in care', value: '86', note: 'Across active cases', icon: Users, tone: 'bg-[#eaf8f0] text-[#1d9a5c]' },
                  { label: 'Pending reviews', value: '3', note: 'Lab results to review', icon: FileText, tone: 'bg-[#fff4e8] text-[#d98a22]' },
                  { label: 'Availability', value: availability ? 'Available' : 'Unavailable', note: 'Accepting appointments', icon: CheckCircle2, tone: availability ? 'bg-[#eaf8f0] text-[#1d9a5c]' : 'bg-[#fff4e8] text-[#d98a22]' },
                ].map(({ label, value, note, icon: Icon, tone }) => <article key={label} className="rounded-xl border border-[#e7edf4] bg-white p-3.5 shadow-sm sm:p-4"><div className="flex items-start justify-between gap-2"><div><p className="mb-0 text-[9px] font-medium text-[#8090a3] sm:text-[10px]">{label}</p><strong className="mt-1 block text-[21px] font-bold leading-tight text-[#263548]">{value}</strong></div><span className={`grid size-9 place-items-center rounded-lg ${tone}`}><Icon size={17} /></span></div><p className="mb-0 mt-2 text-[8px] text-[#99a5b3] sm:text-[9px]">{note}</p></article>)}
              </section>

              <section className="mb-4 grid gap-4 xl:grid-cols-12" aria-label="Clinical activity charts">
                <article className="rounded-xl border border-[#e7edf4] bg-white p-4 shadow-sm xl:col-span-7"><div className="flex items-start justify-between"><div><h2 className="mb-0 text-[12px] font-bold text-[#2b3a4e]">Consultations this week</h2><p className="mb-0 mt-1 text-[9px] text-[#91a0b0]">Patient visits by day</p></div><span className="rounded-lg bg-[#edf4ff] px-2 py-1 text-[8px] font-semibold text-[#2868f0]">Weekly</span></div><div className="mt-4 flex h-32 items-end justify-around gap-3 border-b border-[#e8edf3] bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_31px,#edf1f6_32px)] px-2">{weeklyActivity.map(({ day, height }, index) => <div key={day} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className={`w-full max-w-9 rounded-t-md ${index % 2 ? 'bg-[#72a2ff]' : 'bg-[#2e70f3]'} ${height}`} /><small className="mb-1 text-[8px] text-[#94a0ae]">{day}</small></div>)}</div></article>
                <article className="rounded-xl border border-[#e7edf4] bg-white p-4 shadow-sm xl:col-span-5"><div><h2 className="mb-0 text-[12px] font-bold text-[#2b3a4e]">Clinical overview</h2><p className="mb-0 mt-1 text-[9px] text-[#91a0b0]">Care activity this month</p></div><div className="mt-4 space-y-3">{[{ label: 'Follow-up visits', value: '68%', width: 'w-[68%]', color: 'bg-[#3477f4]' }, { label: 'New consultations', value: '52%', width: 'w-[52%]', color: 'bg-[#57a2f5]' }, { label: 'Care plan reviews', value: '84%', width: 'w-[84%]', color: 'bg-[#56bd95]' }].map((item) => <div key={item.label}><div className="mb-1 flex justify-between text-[8px] text-[#748397]"><span>{item.label}</span><strong className="font-semibold text-[#42546b]">{item.value}</strong></div><div className="h-1.5 overflow-hidden rounded-full bg-[#edf1f6]"><span className={`block h-full rounded-full ${item.width} ${item.color}`} /></div></div>)}</div><div className="mt-4 flex items-center gap-2 rounded-lg bg-[#f4f8ff] p-2.5 text-[8px] text-[#748397]"><MessageSquare size={13} className="text-[#4383f5]" />Care team has 2 messages for you</div></article>
              </section>
              {appointmentsTable()}
            </>
          )}

          {activePage === 'Appointments' && appointmentsTable()}
          {activePage === 'Patients' && patientsTable()}

          {activePage === 'Medical Records' && (
            <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="Recent medical records">
              {patients.filter((patient) => `${patient.id} ${patient.name} ${patient.condition}`.toLowerCase().includes(search.toLowerCase())).map((patient) => <article key={patient.id} className="rounded-xl border border-[#e7edf4] bg-white p-4 shadow-sm"><div className="flex items-start justify-between"><div><span className="text-[8px] font-semibold uppercase tracking-wide text-[#4383f5]">{patient.id}</span><h2 className="mb-0 mt-1 text-[11px] font-bold text-[#34455a]">{patient.name}</h2></div><FileText size={15} className="text-[#89a0bd]" /></div><p className="mb-0 mt-3 text-[9px] font-medium text-[#52657d]">{patient.condition}</p><p className="mb-0 mt-1 text-[8px] leading-relaxed text-[#8997a8]">Latest clinical note: continue monitoring symptoms and follow the current care plan.</p><span className="mt-3 block text-[8px] text-[#a0aab6]">Last updated {patient.lastVisit}</span></article>)}
            </section>
          )}

          {activePage === 'Prescriptions' && (
            <section className="overflow-hidden rounded-xl border border-[#e7edf4] bg-white shadow-sm"><div className="border-b border-[#edf1f5] px-4 py-3.5"><h2 className="mb-0 text-[13px] font-bold text-[#2b3a4e]">Active prescriptions</h2><p className="mb-0 mt-1 text-[9px] text-[#91a0b0]">Current orders and renewal reminders</p></div><div className="overflow-x-auto"><table className="w-full min-w-[600px] border-collapse text-left"><thead><tr className="bg-[#f8fafc] text-[8px] font-semibold uppercase tracking-wide text-[#93a0af]"><th className="px-4 py-2.5">Prescription ID</th><th className="px-3 py-2.5">Patient</th><th className="px-3 py-2.5">Medicine</th><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Status</th></tr></thead><tbody>{prescriptions.filter((prescription) => `${prescription.id} ${prescription.patient} ${prescription.medicine}`.toLowerCase().includes(search.toLowerCase())).map((prescription) => <tr key={prescription.id} className="border-t border-[#eff3f7]"><td className="px-4 py-3 text-[9px] font-semibold text-[#59708d]">{prescription.id}</td><td className="px-3 py-3 text-[9px] font-medium text-[#39495d]">{prescription.patient}</td><td className="px-3 py-3 text-[9px] text-[#68798d]">{prescription.medicine}</td><td className="px-3 py-3 text-[9px] text-[#68798d]">{prescription.date}</td><td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-[8px] font-semibold ${prescription.status === 'Active' ? 'bg-[#e9f8ef] text-[#238b56]' : 'bg-[#fff4e6] text-[#b77a20]'}`}>{prescription.status}</span></td></tr>)}</tbody></table></div></section>
          )}

          {activePage === 'Settings' && (
            <section className="max-w-2xl rounded-xl border border-[#e7edf4] bg-white p-4 shadow-sm"><h2 className="mb-0 text-[13px] font-bold text-[#2b3a4e]">Clinical profile</h2><p className="mb-4 mt-1 text-[9px] text-[#91a0b0]">Manage your profile and appointment availability.</p><div className="flex items-center justify-between gap-4 border-t border-[#edf1f5] py-3"><span><strong className="block text-[9px] font-semibold text-[#485a70]">Accept new appointments</strong><small className="mt-1 block text-[8px] text-[#8997a8]">Set whether patients can book an appointment with you.</small></span><button role="switch" aria-checked={availability} onClick={() => setAvailability((current) => !current)} className={`relative h-6 w-11 rounded-full transition ${availability ? 'bg-[#2868f0]' : 'bg-[#c6cfda]'}`}><span className={`absolute top-1 size-4 rounded-full bg-white transition ${availability ? 'left-6' : 'left-1'}`} /></button></div><div className="grid gap-3 border-t border-[#edf1f5] py-4 sm:grid-cols-2"><label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Doctor name<input readOnly value="Dr. Olivia Bennett" className="h-9 rounded-lg border border-[#e2e8ef] bg-[#f8fafc] px-3 text-[10px] text-[#65768b]" /></label><label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Specialization<input readOnly value="Cardiology" className="h-9 rounded-lg border border-[#e2e8ef] bg-[#f8fafc] px-3 text-[10px] text-[#65768b]" /></label></div></section>
          )}
        </div>
      </main>

      {selectedAppointment && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15243a]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSelectedAppointment(null) }}><section role="dialog" aria-modal="true" aria-labelledby="appointment-details-title" className="w-full max-w-sm rounded-2xl border border-[#e5ebf2] bg-white p-5 shadow-2xl"><div className="flex items-start justify-between"><div><span className="text-[8px] font-semibold uppercase tracking-wide text-[#2868f0]">{selectedAppointment.id}</span><h2 id="appointment-details-title" className="mb-0 mt-1 text-sm font-bold text-[#2b3a4e]">{selectedAppointment.patient}</h2><p className="mb-0 mt-1 text-[9px] text-[#8c99a9]">{selectedAppointment.visit}</p></div><button onClick={() => setSelectedAppointment(null)} aria-label="Close appointment details" className="grid size-8 place-items-center rounded-lg text-[#7b8998] hover:bg-[#f2f5f8]"><X size={16} /></button></div><div className="mt-4 space-y-3 border-t border-[#edf1f5] pt-4 text-[9px] text-[#65768b]"><p className="flex items-center gap-2"><UserRound size={13} className="text-[#8b9bb0]" />{selectedAppointment.patientId}</p><p className="flex items-center gap-2"><Clock3 size={13} className="text-[#8b9bb0]" />{selectedAppointment.time}</p><p className="flex items-center gap-2"><CheckCircle2 size={13} className="text-[#8b9bb0]" />{selectedAppointment.status}</p></div></section></div>}

      {selectedPatient && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15243a]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSelectedPatientId('') }}><section role="dialog" aria-modal="true" aria-labelledby="patient-details-title" className="w-full max-w-sm rounded-2xl border border-[#e5ebf2] bg-white p-5 shadow-2xl"><div className="flex items-start justify-between"><div><span className="text-[8px] font-semibold uppercase tracking-wide text-[#2868f0]">{selectedPatient.id}</span><h2 id="patient-details-title" className="mb-0 mt-1 text-sm font-bold text-[#2b3a4e]">{selectedPatient.name}</h2></div><button onClick={() => setSelectedPatientId('')} aria-label="Close patient details" className="grid size-8 place-items-center rounded-lg text-[#7b8998] hover:bg-[#f2f5f8]"><X size={16} /></button></div><div className="mt-4 space-y-2 border-t border-[#edf1f5] pt-4 text-[9px] text-[#65768b]"><p>Age: {selectedPatient.age}</p><p>Primary condition: {selectedPatient.condition}</p><p>Last visit: {selectedPatient.lastVisit}</p></div></section></div>}
    </div>
  )
}

export default DoctorDashboard