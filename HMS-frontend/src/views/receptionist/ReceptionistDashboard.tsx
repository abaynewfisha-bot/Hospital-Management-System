import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Appointment as ApiAppointment } from '../../models/appointment'
import type { Patient as ApiPatient } from '../../models/patient'
import { appointmentService } from '../../services/appointmentService'
import { doctorService } from '../../services/doctorService'
import { patientService } from '../../services/patientService'
import { isLocalDemoMode } from '../../services/api'
import {
  ArrowLeft,
  Bell,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CalendarX,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileSearch,
  LayoutDashboard,
  MapPin,
  Printer,
  Search,
  Stethoscope,
  UserPlus,
  Users,
  X,
} from 'lucide-react'

type ReceptionPage = 'Dashboard' | 'Register Patient' | 'Search Patients' | 'Appointments' | 'Doctor Availability'
type AppointmentStatus = 'Scheduled' | 'Pending' | 'Completed' | 'Cancelled'
type Patient = {
  id: string
  recordId?: number
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: string
  phone: string
  email: string
}
type Appointment = {
  id: string
  recordId?: number
  patientId: string
  patient: string
  doctor: string
  specialty: string
  date: string
  time: string
  reason: string
  status: AppointmentStatus
}
type Doctor = {
  recordId?: number
  name: string
  specialty: string
  available: boolean
  nextAvailable: string
  slots: string[]
}
type AppointmentModal = { kind: 'schedule'; doctor?: string } | { kind: 'reschedule'; appointment: Appointment } | null

function localDateValue() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

const today = localDateValue()

const initialPatients: Patient[] = [
  { id: 'PT-24081', firstName: 'John', lastName: 'Doe', dateOfBirth: '1987-04-14', gender: 'Male', phone: '555-018-2451', email: 'john.doe@example.com' },
  { id: 'PT-24082', firstName: 'Yelena', lastName: 'Davis', dateOfBirth: '1992-09-22', gender: 'Female', phone: '555-019-3042', email: 'yelena.davis@example.com' },
  { id: 'PT-24083', firstName: 'Eleanor', lastName: 'Pena', dateOfBirth: '1978-01-09', gender: 'Female', phone: '555-011-7788', email: 'eleanor.pena@example.com' },
]

const initialDoctors: Doctor[] = [
  { name: 'Dr. Jacob Jones', specialty: 'Family Medicine', available: true, nextAvailable: '09:00 AM', slots: ['09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM'] },
  { name: 'Dr. Emma Wilson', specialty: 'Cardiology', available: true, nextAvailable: '10:30 AM', slots: ['10:30 AM', '11:30 AM', '02:00 PM'] },
  { name: 'Dr. Robert Fox', specialty: 'Pediatrics', available: false, nextAvailable: 'Tomorrow, 08:30 AM', slots: ['08:30 AM', '09:30 AM', '01:30 PM'] },
  { name: 'Dr. Leslie Alexander', specialty: 'Orthopedics', available: true, nextAvailable: '01:00 PM', slots: ['01:00 PM', '02:00 PM', '03:00 PM'] },
]

const initialAppointments: Appointment[] = [
  { id: 'APT-5301', patientId: 'PT-24081', patient: 'John Doe', doctor: 'Dr. Jacob Jones', specialty: 'Family Medicine', date: today, time: '09:00 AM', reason: 'Annual check-up', status: 'Pending' },
  { id: 'APT-5302', patientId: 'PT-24082', patient: 'Yelena Davis', doctor: 'Dr. Emma Wilson', specialty: 'Cardiology', date: today, time: '11:00 AM', reason: 'Cardiology follow-up', status: 'Scheduled' },
  { id: 'APT-5303', patientId: 'PT-24083', patient: 'Eleanor Pena', doctor: 'Dr. Leslie Alexander', specialty: 'Orthopedics', date: today, time: '01:30 PM', reason: 'Knee pain consultation', status: 'Scheduled' },
  { id: 'APT-5298', patientId: 'PT-24081', patient: 'John Doe', doctor: 'Dr. Jacob Jones', specialty: 'Family Medicine', date: today, time: '08:00 AM', reason: 'Lab review', status: 'Completed' },
]

const pages: { label: ReceptionPage; icon: typeof LayoutDashboard }[] = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Register Patient', icon: UserPlus },
  { label: 'Search Patients', icon: FileSearch },
  { label: 'Appointments', icon: CalendarCheck },
  { label: 'Doctor Availability', icon: Stethoscope },
]

const statusClass: Record<AppointmentStatus, string> = {
  Scheduled: 'bg-blue-50 text-blue-700',
  Pending: 'bg-amber-50 text-amber-700',
  Completed: 'bg-emerald-50 text-emerald-700',
  Cancelled: 'bg-rose-50 text-rose-700',
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${date}T00:00:00`))
}

function timeForInput(time: string) {
  const match = time.match(/^(\d{1,2}):(\d{2})\s?(AM|PM)$/i)
  if (!match) return '09:00'
  let hours = Number(match[1]) % 12
  if (match[3].toUpperCase() === 'PM') hours += 12
  return `${String(hours).padStart(2, '0')}:${match[2]}`
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character)
}

function printAppointment(appointment: Appointment) {
  const printWindow = window.open('', '_blank', 'width=640,height=720')
  if (!printWindow) {
    window.alert('Allow pop-ups to print the appointment confirmation.')
    return
  }
  printWindow.document.write(`<!doctype html><html><head><title>Appointment ${escapeHtml(appointment.id)}</title></head><body><main><h1>MediSphere Hospital</h1><h2>Appointment confirmation</h2><hr><dl><dt>Confirmation number</dt><dd>${escapeHtml(appointment.id)}</dd><dt>Patient</dt><dd>${escapeHtml(appointment.patient)}</dd><dt>Doctor</dt><dd>${escapeHtml(appointment.doctor)}</dd><dt>Specialty</dt><dd>${escapeHtml(appointment.specialty)}</dd><dt>Date</dt><dd>${escapeHtml(formatDate(appointment.date))}</dd><dt>Time</dt><dd>${escapeHtml(appointment.time)}</dd><dt>Visit reason</dt><dd>${escapeHtml(appointment.reason)}</dd><dt>Status</dt><dd>${escapeHtml(appointment.status)}</dd></dl><hr><p>Please arrive 15 minutes before your appointment.</p></main><script>window.onload=()=>window.print()</script></body></html>`)
  printWindow.document.close()
}

function ReceptionistDashboard({
  onBack,
  onLogout,
  onPatients,
  onAppointments,
}: {
  onBack: () => void
  onLogout?: () => void
  onPatients: () => void
  onAppointments: () => void
}) {
  const [activePage, setActivePage] = useState<ReceptionPage>('Dashboard')
  const [patients, setPatients] = useState(isLocalDemoMode ? initialPatients : [])
  const [appointments, setAppointments] = useState(isLocalDemoMode ? initialAppointments : [])
  const [doctors, setDoctors] = useState(isLocalDemoMode ? initialDoctors : [])
  const [patientSearch, setPatientSearch] = useState('')
  const [appointmentSearch, setAppointmentSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [availabilityPeriod, setAvailabilityPeriod] = useState('Today')
  const [modal, setModal] = useState<AppointmentModal>(null)
  const [notice, setNotice] = useState('')

  function toPatient(patient: ApiPatient): Patient {
    return {
      id: patient.patientNumber,
      recordId: patient.id,
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth ?? '',
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email ?? '',
    }
  }

  function toAppointment(appointment: ApiAppointment): Appointment {
    const status = appointment.status === 'requested' ? 'Pending'
      : appointment.status === 'completed' ? 'Completed'
        : appointment.status === 'cancelled' || appointment.status === 'no_show' ? 'Cancelled'
          : 'Scheduled'
    return {
      id: appointment.appointmentNumber,
      recordId: appointment.id,
      patientId: String(appointment.patientId),
      patient: `${appointment.patientFirstName ?? ''} ${appointment.patientLastName ?? ''}`.trim(),
      doctor: `Dr. ${appointment.doctorFirstName ?? ''} ${appointment.doctorLastName ?? ''}`.trim(),
      specialty: appointment.specialization ?? '',
      date: appointment.scheduledAt.slice(0, 10),
      time: new Date(appointment.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      reason: appointment.reason ?? appointment.visitType,
      status,
    }
  }

  useEffect(() => {
    Promise.all([
      patientService.list({ limit: 100 }),
      appointmentService.list({ limit: 100 }),
      doctorService.list({ limit: 100 }),
    ]).then(([patientRows, appointmentRows, doctorRows]) => {
      setPatients(patientRows.map(toPatient))
      setAppointments(appointmentRows.map(toAppointment))
      setDoctors(doctorRows.map((doctor) => ({
        recordId: doctor.id,
        name: `Dr. ${doctor.firstName} ${doctor.lastName}`,
        specialty: doctor.specialization,
        available: doctor.availability === 'available',
        nextAvailable: 'See schedule',
        slots: [],
      })))
    }).catch((error: unknown) => {
      showNotice(error instanceof Error ? error.message : 'Could not load reception data.')
    })
  }, [])

  const filteredPatients = useMemo(() => patients.filter((patient) =>
    `${patient.firstName} ${patient.lastName} ${patient.id} ${patient.phone} ${patient.email}`.toLowerCase().includes(patientSearch.toLowerCase()),
  ), [patientSearch, patients])
  const filteredAppointments = useMemo(() => appointments.filter((appointment) => {
    const matchesText = `${appointment.id} ${appointment.patient} ${appointment.doctor} ${appointment.reason}`.toLowerCase().includes(appointmentSearch.toLowerCase())
    const matchesStatus = statusFilter === 'All statuses' || appointment.status === statusFilter
    return matchesText && matchesStatus
  }), [appointmentSearch, appointments, statusFilter])

  const todayAppointments = appointments.filter((appointment) => appointment.date === today && appointment.status !== 'Cancelled')
  const doctorAvailabilityCount = doctors.filter((doctor) => doctor.available).length

  function showNotice(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  async function registerPatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const input = {
      firstName: String(formData.get('firstName')).trim(),
      lastName: String(formData.get('lastName')).trim(),
      dateOfBirth: String(formData.get('dateOfBirth')),
      gender: String(formData.get('gender')).toLowerCase().replaceAll(' ', '_') as ApiPatient['gender'],
      phone: String(formData.get('phone')).trim(),
      email: String(formData.get('email')).trim(),
    }
    try {
      const patient = toPatient(await patientService.create(input))
      setPatients((current) => [patient, ...current])
      setPatientSearch(patient.id)
      setActivePage('Search Patients')
      showNotice(`${patient.firstName} ${patient.lastName} registered successfully.`)
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not register patient.')
    }
  }

  async function saveAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!modal) return
    const formData = new FormData(event.currentTarget)
    const doctor = doctors.find((item) => item.name === String(formData.get('doctor')))
    if (!doctor || !doctor.available) {
      showNotice('Select a doctor with available appointment times.')
      return
    }
    const date = String(formData.get('date'))
    const reason = String(formData.get('reason') ?? '').trim()

    if (modal.kind === 'reschedule') {
      try {
        const moved = await appointmentService.reschedule(
          modal.appointment.recordId!,
          `${date}T${String(formData.get('time'))}:00`,
        )
        setAppointments((current) => [toAppointment(moved), ...current.filter((appointment) => appointment.id !== modal.appointment.id)])
        showNotice(`Appointment ${modal.appointment.id} rescheduled.`)
      } catch (error) {
        showNotice(error instanceof Error ? error.message : 'Could not reschedule appointment.')
        return
      }
    } else {
      const patientId = String(formData.get('patientId'))
      const patient = patients.find((item) => item.id === patientId)
      if (!patient) {
        showNotice('Select a patient before scheduling.')
        return
      }
      try {
        const saved = await appointmentService.create({
          patientId: patient.recordId!,
          doctorId: doctor.recordId!,
          scheduledAt: `${date}T${String(formData.get('time'))}:00`,
          visitType: reason || 'General Visit',
          reason,
        })
        setAppointments((current) => [toAppointment(saved), ...current])
        showNotice('Appointment scheduled successfully.')
      } catch (error) {
        showNotice(error instanceof Error ? error.message : 'Could not schedule appointment.')
        return
      }
    }
    setModal(null)
    setActivePage('Appointments')
  }

  async function cancelAppointment(appointment: Appointment) {
    if (!appointment.recordId) return
    try {
      await appointmentService.changeStatus(appointment.recordId, 'cancelled')
      setAppointments((current) => current.map((item) => item.id === appointment.id ? { ...item, status: 'Cancelled' } : item))
      showNotice(`Appointment ${appointment.id} cancelled.`)
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not cancel appointment.')
    }
  }

  function appointmentActions(appointment: Appointment) {
    const canChange = appointment.status === 'Scheduled' || appointment.status === 'Pending'
    return (
      <div className="flex flex-wrap items-center justify-end gap-1">
        {canChange && <button onClick={() => setModal({ kind: 'reschedule', appointment })} className="flex items-center gap-1 rounded-md border border-[#dce3ed] px-2 py-1.5 text-[8px] font-medium text-[#52637a] hover:bg-[#f4f7fb]"><CalendarClock size={11} />Reschedule</button>}
        {canChange && <button onClick={() => cancelAppointment(appointment)} className="flex items-center gap-1 rounded-md border border-[#f1dada] px-2 py-1.5 text-[8px] font-medium text-[#b84a4a] hover:bg-[#fff5f5]"><CalendarX size={11} />Cancel</button>}
        <button onClick={() => printAppointment(appointment)} className="flex items-center gap-1 rounded-md bg-[#eaf2ff] px-2 py-1.5 text-[8px] font-semibold text-[#2866b1] hover:bg-[#dceaff]"><Printer size={11} />Print</button>
      </div>
    )
  }

  function appointmentTable(rows: Appointment[]) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[790px] border-collapse text-left">
          <thead><tr className="bg-[#f7f8fb] text-[8px] font-semibold uppercase tracking-wide text-[#788397]">
            <th className="px-3 py-2.5">Patient</th><th className="px-3 py-2.5">Appointment date</th><th className="px-3 py-2.5">Appointment time</th><th className="px-3 py-2.5">Doctor</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5 text-right">Actions</th>
          </tr></thead>
          <tbody>
            {rows.map((appointment) => (
              <tr key={appointment.id} className="border-t border-[#edf0f4] text-[9px] text-[#48556a]">
                <td className="px-3 py-2.5"><strong className="block font-semibold text-[#27334a]">{appointment.patient}</strong><span className="mt-0.5 block text-[8px] text-[#8792a3]">{appointment.id} · {appointment.reason}</span></td>
                <td className="px-3 py-2.5">{formatDate(appointment.date)}</td>
                <td className="px-3 py-2.5">{appointment.time}</td>
                <td className="px-3 py-2.5"><span className="block">{appointment.doctor}</span><span className="mt-0.5 block text-[8px] text-[#8792a3]">{appointment.specialty}</span></td>
                <td className="px-3 py-2.5"><span className={`rounded-full px-2 py-1 text-[8px] font-semibold ${statusClass[appointment.status]}`}>{appointment.status}</span></td>
                <td className="px-3 py-2.5">{appointmentActions(appointment)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-[10px] text-[#7d899a]">No appointments match your search.</td></tr>}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] font-sans text-[#26324a]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[212px] flex-col border-r border-[#e7eaf0] bg-white px-3 py-4 lg:flex">
        <div className="mb-5 flex items-center gap-2 px-2">
          <span className="grid size-8 place-items-center rounded-lg bg-[#e8f4f2] text-[#258f82]"><CalendarCheck size={17} /></span>
          <span><strong className="block text-[12px] font-bold text-[#29364d]">MediSphere</strong><small className="block text-[8px] text-[#8b95a5]">RECEPTION PORTAL</small></span>
        </div>
        <div className="mb-4 rounded-lg border border-[#e8ebf0] bg-[#fafbfd] p-2.5">
          <strong className="block text-[9px] font-semibold text-[#3d4a61]">PulseCare Hospital</strong>
          <span className="mt-1 flex items-center gap-1 text-[8px] text-[#8290a1]"><MapPin size={9} /> 21st Avenue, New York</span>
        </div>
        <nav className="flex flex-col gap-1" aria-label="Reception workspace">
          {pages.map(({ label, icon: Icon }) => (
            <button key={label} onClick={() => setActivePage(label)} aria-current={activePage === label ? 'page' : undefined} className={`flex min-h-[35px] items-center gap-2.5 rounded-md px-2.5 text-left text-[9px] transition ${activePage === label ? 'bg-[#e7f1fc] font-semibold text-[#2773bd]' : 'text-[#69758a] hover:bg-[#f3f5f9] hover:text-[#31405a]'}`}>
              <Icon size={13} />{label}
              {label === 'Appointments' && <span className="ml-auto rounded-full bg-[#eef2f8] px-1.5 py-0.5 text-[7px] text-[#64728a]">{todayAppointments.length}</span>}
            </button>
          ))}
        </nav>
        <div className="mb-2 mt-5 border-t border-[#edf0f4] pt-3">
          <span className="px-2 text-[8px] font-semibold uppercase tracking-wide text-[#9aa4b2]">Hospital modules</span>
          <button onClick={onPatients} className="mt-1 flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[9px] text-[#69758a] hover:bg-[#f3f5f9]"><Users size={13} />Patient Management</button>
          <button onClick={onAppointments} className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[9px] text-[#69758a] hover:bg-[#f3f5f9]"><CalendarDays size={13} />Appointment Management</button>
        </div>
        <button onClick={onBack} className="mt-auto flex h-9 items-center gap-2 rounded-md border border-[#e3e7ed] px-2.5 text-left text-[9px] font-medium text-[#68758a] hover:bg-[#f6f7fa]"><ArrowLeft size={12} />Hospital dashboard</button>
      </aside>

      <header className="sticky top-0 z-20 flex h-[58px] items-center justify-between border-b border-[#e7eaf0] bg-white px-3 sm:px-5 lg:ml-[212px]">
        <div><h1 className="m-0 text-[14px] font-bold text-[#27334a] sm:text-[16px]">Receptionist Dashboard</h1><p className="m-0 text-[8px] text-[#8691a3]">Patient access and appointment coordination</p></div>
        <div className="flex items-center gap-2">
          <label className="hidden h-8 w-48 items-center gap-2 rounded-full border border-[#e7eaf0] px-3 text-[#8792a3] sm:flex"><Search size={12} /><span className="sr-only">Search patients and appointments</span><input value={patientSearch} onChange={(event) => setPatientSearch(event.target.value)} onFocus={() => setActivePage('Search Patients')} placeholder="Search patients..." className="min-w-0 flex-1 bg-transparent text-[9px] outline-none placeholder:text-[#9aa4b2]" /></label>
          <button className="relative grid size-8 place-items-center rounded-lg text-[#6d7a8e] hover:bg-[#f2f4f8]" aria-label="Notifications"><Bell size={14} /><span className="absolute right-2 top-2 size-1.5 rounded-full bg-rose-500" /></button>
          <button onClick={onLogout ?? onBack} className="flex items-center gap-1.5 rounded-full bg-[#e7f0f8] px-1.5 py-1 text-left hover:bg-red-50" aria-label="Sign out receptionist"><span className="grid size-6 place-items-center rounded-full bg-[#8fb4d0] text-[8px] font-bold text-white">RJ</span><span className="hidden text-[8px] font-semibold text-[#56647a] sm:block">Receptionist</span><ChevronDown size={11} className="text-[#7a8698]" /></button>
        </div>
      </header>

      <nav className="flex gap-1 overflow-x-auto border-b border-[#e7eaf0] bg-white px-2 py-1.5 lg:hidden" aria-label="Reception workspace">
        {pages.map(({ label, icon: Icon }) => <button key={label} onClick={() => setActivePage(label)} className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] ${activePage === label ? 'bg-[#e7f1fc] font-semibold text-[#2773bd]' : 'text-[#69758a]'}`}><Icon size={12} />{label}</button>)}
      </nav>

      <main className="mx-auto max-w-[1500px] px-3 pb-8 pt-4 sm:px-5 lg:ml-[212px] lg:px-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-[8px] font-semibold uppercase tracking-wide text-[#238d85]"><span className="size-1.5 rounded-full bg-emerald-500" />Front desk operations</div>
            <h2 className="m-0 text-[20px] font-bold tracking-tight text-[#25324a]">{activePage}</h2>
            <p className="mb-0 mt-1 text-[9px] text-[#8390a3]">{activePage === 'Dashboard' ? 'Register patients and coordinate today’s appointments.' : `Manage ${activePage.toLowerCase()} tasks for PulseCare Hospital.`}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-8 items-center gap-1.5 rounded-md border border-[#e3e8ef] bg-white px-2.5 text-[8px] text-[#67748a]"><CalendarDays size={12} />{formatDate(today)}</span>
            <button onClick={() => setModal({ kind: 'schedule' })} className="flex h-8 items-center gap-1.5 rounded-md bg-[#347bc4] px-3 text-[9px] font-semibold text-white shadow-sm hover:bg-[#2868aa]"><CalendarPlus size={12} />Schedule Appointment</button>
          </div>
        </div>

        {activePage === 'Dashboard' && (
          <>
            <section className="mb-3 grid grid-cols-2 gap-2.5 xl:grid-cols-4" aria-label="Reception summary">
              {[
                { label: 'Appointments Today', value: todayAppointments.length, icon: CalendarCheck, tone: 'text-blue-600 bg-blue-50' },
                { label: 'Registered Patients', value: patients.length, icon: Users, tone: 'text-violet-600 bg-violet-50' },
                { label: 'Doctors Available', value: doctorAvailabilityCount, icon: Stethoscope, tone: 'text-emerald-600 bg-emerald-50' },
                { label: 'Awaiting Confirmation', value: appointments.filter((appointment) => appointment.status === 'Pending').length, icon: Clock3, tone: 'text-amber-600 bg-amber-50' },
              ].map(({ label, value, icon: Icon, tone }) => (
                <article key={label} className="flex items-center gap-3 rounded-lg border border-[#e5e9f0] bg-white p-3 shadow-sm">
                  <span className={`grid size-9 place-items-center rounded-lg ${tone}`}><Icon size={16} /></span>
                  <div><span className="block text-[8px] font-medium text-[#79869a]">{label}</span><strong className="mt-0.5 block text-[19px] font-bold leading-none text-[#29364e]">{value}</strong></div>
                </article>
              ))}
            </section>

            <section className="mb-3 grid gap-3 xl:grid-cols-[0.85fr_1.15fr]">
              <div className="rounded-lg border border-[#e5e9f0] bg-white p-3 shadow-sm">
                <div className="mb-2"><h3 className="m-0 text-[10px] font-bold text-[#2c3850]">Quick Actions</h3><p className="mb-0 mt-0.5 text-[8px] text-[#8a95a5]">Common front desk tasks</p></div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setActivePage('Register Patient')} className="flex min-h-14 items-center gap-2 rounded-md border border-[#e4e9f0] px-2.5 text-left hover:border-[#9fc5e8] hover:bg-[#f7fbff]"><span className="grid size-7 place-items-center rounded-md bg-blue-50 text-blue-600"><UserPlus size={14} /></span><span className="text-[8px] font-semibold text-[#4c5a71]">Register Patient</span></button>
                  <button onClick={() => setActivePage('Search Patients')} className="flex min-h-14 items-center gap-2 rounded-md border border-[#e4e9f0] px-2.5 text-left hover:border-[#9fc5e8] hover:bg-[#f7fbff]"><span className="grid size-7 place-items-center rounded-md bg-violet-50 text-violet-600"><FileSearch size={14} /></span><span className="text-[8px] font-semibold text-[#4c5a71]">Search Patients</span></button>
                  <button onClick={() => setModal({ kind: 'schedule' })} className="flex min-h-14 items-center gap-2 rounded-md border border-[#e4e9f0] px-2.5 text-left hover:border-[#9fc5e8] hover:bg-[#f7fbff]"><span className="grid size-7 place-items-center rounded-md bg-emerald-50 text-emerald-600"><CalendarPlus size={14} /></span><span className="text-[8px] font-semibold text-[#4c5a71]">Schedule Appointment</span></button>
                  <button onClick={() => setActivePage('Doctor Availability')} className="flex min-h-14 items-center gap-2 rounded-md border border-[#e4e9f0] px-2.5 text-left hover:border-[#9fc5e8] hover:bg-[#f7fbff]"><span className="grid size-7 place-items-center rounded-md bg-amber-50 text-amber-600"><Clock3 size={14} /></span><span className="text-[8px] font-semibold text-[#4c5a71]">Doctor Availability</span></button>
                </div>
              </div>

              <div className="rounded-lg border border-[#e5e9f0] bg-white p-3 shadow-sm">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div><h3 className="m-0 text-[10px] font-bold text-[#2c3850]">Doctor Availability</h3><p className="mb-0 mt-0.5 text-[8px] text-[#8a95a5]">Available providers and next appointment slots</p></div>
                  <button onClick={() => setActivePage('Doctor Availability')} className="text-[8px] font-semibold text-[#2773bd] hover:underline">View schedule</button>
                </div>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {doctors.map((doctor) => (
                    <div key={doctor.name} className="flex items-center justify-between gap-2 rounded-md bg-[#f8f9fb] px-2.5 py-2">
                      <div className="flex min-w-0 items-center gap-2"><span className={`size-2 shrink-0 rounded-full ${doctor.available ? 'bg-emerald-500' : 'bg-slate-400'}`} /><div className="min-w-0"><strong className="block truncate text-[8px] font-semibold text-[#39465d]">{doctor.name}</strong><span className="block text-[7px] text-[#8792a3]">{doctor.specialty}</span></div></div>
                      <span className={`shrink-0 text-[7px] font-semibold ${doctor.available ? 'text-emerald-700' : 'text-[#8993a2]'}`}>{doctor.available ? doctor.nextAvailable : 'Unavailable'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-[#e5e9f0] bg-white shadow-sm" aria-labelledby="today-appointments-title">
              <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                <div><h3 id="today-appointments-title" className="m-0 text-[10px] font-bold text-[#2c3850]">Today’s Appointments</h3><p className="mb-0 mt-0.5 text-[8px] text-[#8792a3]">Manage confirmations and patient visit details</p></div>
                <button onClick={() => setActivePage('Appointments')} className="text-[8px] font-semibold text-[#2773bd] hover:underline">View all</button>
              </div>
              {appointmentTable(todayAppointments.slice(0, 4))}
            </section>
          </>
        )}

        {activePage === 'Register Patient' && (
          <section className="rounded-lg border border-[#e5e9f0] bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-blue-50 text-blue-600"><UserPlus size={15} /></span><div><h3 className="m-0 text-[11px] font-bold text-[#2c3850]">New Patient Registration</h3><p className="mb-0 mt-0.5 text-[8px] text-[#8792a3]">Enter patient details to create a hospital record.</p></div></div>
            <form onSubmit={registerPatient} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d]">First name<input name="firstName" required className="h-9 rounded-md border border-[#dfe4ec] px-2.5 text-[10px] font-normal text-[#344158] outline-none focus:border-[#72a9d8]" placeholder="First name" /></label>
              <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d]">Last name<input name="lastName" required className="h-9 rounded-md border border-[#dfe4ec] px-2.5 text-[10px] font-normal text-[#344158] outline-none focus:border-[#72a9d8]" placeholder="Last name" /></label>
              <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d]">Date of birth<input name="dateOfBirth" type="date" required max={today} className="h-9 rounded-md border border-[#dfe4ec] px-2.5 text-[10px] font-normal text-[#344158] outline-none focus:border-[#72a9d8]" /></label>
              <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d]">Gender<select name="gender" className="h-9 rounded-md border border-[#dfe4ec] bg-white px-2.5 text-[10px] font-normal text-[#344158] outline-none focus:border-[#72a9d8]"><option>Female</option><option>Male</option><option>Non-binary</option><option>Prefer not to say</option></select></label>
              <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d]">Phone number<input name="phone" type="tel" required className="h-9 rounded-md border border-[#dfe4ec] px-2.5 text-[10px] font-normal text-[#344158] outline-none focus:border-[#72a9d8]" placeholder="555-000-0000" /></label>
              <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d]">Email address<input name="email" type="email" className="h-9 rounded-md border border-[#dfe4ec] px-2.5 text-[10px] font-normal text-[#344158] outline-none focus:border-[#72a9d8]" placeholder="patient@example.com" /></label>
              <div className="flex flex-wrap justify-end gap-2 pt-1 sm:col-span-2 xl:col-span-3"><button type="button" onClick={() => setActivePage('Dashboard')} className="rounded-md border border-[#dfe4ec] px-3 py-2 text-[9px] font-semibold text-[#637188] hover:bg-[#f7f8fb]">Cancel</button><button type="submit" className="flex items-center gap-1.5 rounded-md bg-[#347bc4] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#2868aa]"><CheckCircle2 size={12} />Register Patient</button></div>
            </form>
          </section>
        )}

        {activePage === 'Search Patients' && (
          <section className="overflow-hidden rounded-lg border border-[#e5e9f0] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
              <div><h3 className="m-0 text-[10px] font-bold text-[#2c3850]">Search Existing Patients</h3><p className="mb-0 mt-0.5 text-[8px] text-[#8792a3]">Search by patient name, record number, phone, or email.</p></div>
              <label className="flex h-8 w-full max-w-[310px] items-center gap-2 rounded-md border border-[#e1e6ee] px-2.5 text-[#8490a2]"><Search size={12} /><span className="sr-only">Search registered patients</span><input value={patientSearch} onChange={(event) => setPatientSearch(event.target.value)} placeholder="Search patients..." className="min-w-0 flex-1 bg-transparent text-[9px] text-[#344158] outline-none placeholder:text-[#9aa4b2]" /></label>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] border-collapse text-left">
                <thead><tr className="bg-[#f7f8fb] text-[8px] font-semibold uppercase tracking-wide text-[#788397]"><th className="px-3 py-2.5">Patient</th><th className="px-3 py-2.5">Record ID</th><th className="px-3 py-2.5">Date of Birth</th><th className="px-3 py-2.5">Phone</th><th className="px-3 py-2.5">Email</th></tr></thead>
                <tbody>{filteredPatients.map((patient) => <tr key={patient.id} className="border-t border-[#edf0f4] text-[9px] text-[#536078]"><td className="px-3 py-2.5 font-semibold text-[#2f3c53]">{patient.firstName} {patient.lastName}</td><td className="px-3 py-2.5">{patient.id}</td><td className="px-3 py-2.5">{formatDate(patient.dateOfBirth)}</td><td className="px-3 py-2.5">{patient.phone}</td><td className="px-3 py-2.5">{patient.email || '—'}</td></tr>)}</tbody>
              </table>
            </div>
            {filteredPatients.length === 0 && <p className="px-4 py-8 text-center text-[10px] text-[#7d899a]">No patients found. Try another search or register a new patient.</p>}
            <div className="flex justify-end border-t border-[#edf0f4] px-3 py-2"><button onClick={() => setActivePage('Register Patient')} className="flex items-center gap-1.5 rounded-md bg-[#347bc4] px-3 py-2 text-[8px] font-semibold text-white hover:bg-[#2868aa]"><UserPlus size={11} />Register new patient</button></div>
          </section>
        )}

        {activePage === 'Appointments' && (
          <section className="overflow-hidden rounded-lg border border-[#e5e9f0] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
              <div><h3 className="m-0 text-[10px] font-bold text-[#2c3850]">Appointment Schedule</h3><p className="mb-0 mt-0.5 text-[8px] text-[#8792a3]">Schedule, reschedule, cancel, and print patient confirmations.</p></div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex h-8 items-center gap-1.5 rounded-md border border-[#e1e6ee] px-2 text-[#8490a2]"><Search size={11} /><span className="sr-only">Search appointments</span><input value={appointmentSearch} onChange={(event) => setAppointmentSearch(event.target.value)} placeholder="Search appointments..." className="w-36 bg-transparent text-[8px] text-[#344158] outline-none placeholder:text-[#9aa4b2]" /></label>
                <select aria-label="Filter appointments by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-8 rounded-md border border-[#e1e6ee] bg-white px-2 text-[8px] text-[#536078]"><option>All statuses</option><option>Scheduled</option><option>Pending</option><option>Completed</option><option>Cancelled</option></select>
              </div>
            </div>
            {appointmentTable(filteredAppointments)}
          </section>
        )}

        {activePage === 'Doctor Availability' && (
          <section className="rounded-lg border border-[#e5e9f0] bg-white p-3 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div><h3 className="m-0 text-[10px] font-bold text-[#2c3850]">Doctor Availability</h3><p className="mb-0 mt-0.5 text-[8px] text-[#8792a3]">Check providers and open slots before booking.</p></div>
              <label className="flex h-8 items-center gap-2 rounded-md border border-[#e1e6ee] px-2.5 text-[8px] text-[#59667c]">View schedule<select value={availabilityPeriod} onChange={(event) => setAvailabilityPeriod(event.target.value)} className="bg-transparent font-semibold outline-none"><option>Today</option><option>This Week</option></select></label>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              {doctors.map((doctor) => (
                <article key={doctor.name} className="rounded-md border border-[#e5e9f0] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2"><span className={`grid size-8 place-items-center rounded-full ${doctor.available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}><Stethoscope size={14} /></span><div><h4 className="m-0 text-[9px] font-semibold text-[#344158]">{doctor.name}</h4><p className="mb-0 mt-0.5 text-[8px] text-[#8792a3]">{doctor.specialty}</p></div></div>
                    <span className={`rounded-full px-2 py-1 text-[7px] font-semibold ${doctor.available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{doctor.available ? 'Available' : 'Unavailable'}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-1.5 text-[8px] text-[#77849a]"><Clock3 size={11} />{availabilityPeriod === 'Today' ? `Next available: ${doctor.nextAvailable}` : 'Weekly schedule'}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">{doctor.slots.map((slot) => <span key={slot} className={`rounded px-2 py-1 text-[7px] font-medium ${doctor.available ? 'bg-[#edf4fc] text-[#3974b5]' : 'bg-[#f1f2f4] text-[#8993a2]'}`}>{slot}</span>)}</div>
                  <button onClick={() => { setModal({ kind: 'schedule', doctor: doctor.name }); setActivePage('Dashboard') }} disabled={!doctor.available} className="mt-3 rounded-md border border-[#dfe5ec] px-2.5 py-1.5 text-[8px] font-semibold text-[#3c6d9d] hover:bg-[#f4f8fc] disabled:cursor-not-allowed disabled:opacity-50">Book with doctor</button>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#172033]/45 p-4" onClick={() => setModal(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="appointment-form-title" onClick={(event) => event.stopPropagation()} className="w-full max-w-lg rounded-xl border border-[#e1e6ee] bg-white p-4 shadow-2xl sm:p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div><h3 id="appointment-form-title" className="m-0 text-[13px] font-bold text-[#29364d]">{modal.kind === 'reschedule' ? 'Reschedule Appointment' : 'Schedule Appointment'}</h3><p className="mb-0 mt-1 text-[8px] text-[#8792a3]">Choose a patient, available provider, and visit time.</p></div>
              <button onClick={() => setModal(null)} aria-label="Close appointment form" className="grid size-7 place-items-center rounded-md text-[#77849a] hover:bg-[#f2f4f8]"><X size={14} /></button>
            </div>
            <form key={modal.kind === 'reschedule' ? modal.appointment.id : 'schedule'} onSubmit={saveAppointment} className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d] sm:col-span-2">Patient<select name="patientId" required defaultValue={modal.kind === 'reschedule' ? modal.appointment.patientId : patients[0]?.id ?? ''} disabled={modal.kind === 'reschedule'} className="h-9 rounded-md border border-[#dfe4ec] bg-white px-2.5 text-[9px] font-normal text-[#344158] outline-none focus:border-[#72a9d8] disabled:bg-[#f5f6f8]">{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.firstName} {patient.lastName} · {patient.id}</option>)}</select></label>
              <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d] sm:col-span-2">Doctor<select name="doctor" required defaultValue={modal.kind === 'reschedule' ? modal.appointment.doctor : modal.doctor ?? doctors.find((doctor) => doctor.available)?.name} className="h-9 rounded-md border border-[#dfe4ec] bg-white px-2.5 text-[9px] font-normal text-[#344158] outline-none focus:border-[#72a9d8]">{doctors.map((doctor) => <option key={doctor.recordId ?? doctor.name} value={doctor.name} disabled={!doctor.available}>{doctor.name} · {doctor.specialty}{doctor.available ? '' : ' · Unavailable'}</option>)}</select></label>
              <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d]">Date<input name="date" type="date" required min={today} defaultValue={modal.kind === 'reschedule' ? modal.appointment.date : today} className="h-9 rounded-md border border-[#dfe4ec] px-2.5 text-[9px] font-normal text-[#344158] outline-none focus:border-[#72a9d8]" /></label>
              <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d]">Time<input name="time" type="time" required defaultValue={modal.kind === 'reschedule' ? timeForInput(modal.appointment.time) : '09:00'} className="h-9 rounded-md border border-[#dfe4ec] px-2.5 text-[9px] font-normal text-[#344158] outline-none focus:border-[#72a9d8]" /></label>
              {modal.kind === 'schedule' && <label className="grid gap-1 text-[8px] font-semibold text-[#5b687d] sm:col-span-2">Reason for visit<input name="reason" required className="h-9 rounded-md border border-[#dfe4ec] px-2.5 text-[9px] font-normal text-[#344158] outline-none focus:border-[#72a9d8]" placeholder="Brief reason for the appointment" /></label>}
              <div className="flex justify-end gap-2 pt-1 sm:col-span-2"><button type="button" onClick={() => setModal(null)} className="rounded-md border border-[#dfe4ec] px-3 py-2 text-[8px] font-semibold text-[#637188] hover:bg-[#f7f8fb]">Cancel</button><button type="submit" className="flex items-center gap-1.5 rounded-md bg-[#347bc4] px-3 py-2 text-[8px] font-semibold text-white hover:bg-[#2868aa]"><CalendarCheck size={11} />{modal.kind === 'reschedule' ? 'Save changes' : 'Confirm appointment'}</button></div>
            </form>
          </section>
        </div>
      )}

      {notice && <div role="status" className="fixed bottom-4 right-4 z-[60] rounded-md bg-[#26334b] px-4 py-2.5 text-[9px] font-medium text-white shadow-lg">{notice}</div>}
    </div>
  )
}

export default ReceptionistDashboard