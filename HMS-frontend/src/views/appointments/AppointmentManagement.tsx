import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Appointment as ApiAppointment } from '../../models/appointment'
import { appointmentService } from '../../services/appointmentService'
import { doctorService } from '../../services/doctorService'
import { patientService } from '../../services/patientService'
import { isLocalDemoMode } from '../../services/api'
import {
  ArrowLeft,
  Bell,
  BriefcaseMedical,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarX,
  Check,
  ChevronDown,
  Clock3,
  CreditCard,
  DollarSign,
  FileText,
  Filter,
  FlaskConical,
  Grid2X2,
  Home,
  List,
  MessageCircle,
  MoreHorizontal,
  Pill,
  Plus,
  Search,
  Settings,
  Share2,
  Star,
  Stethoscope,
  Users,
  Wallet,
  X,
} from 'lucide-react'

type AppointmentStatus = 'Upcoming' | 'Cancelled' | 'Completed' | 'Requested'
type Appointment = {
  id: string
  recordId?: number
  patient: string
  initials: string
  doctor: string
  specialty: string
  date: string
  time: string
  visitType: string
  status: AppointmentStatus
  color: string
}
type AppointmentPage =
  | 'Dashboard'
  | 'Requests'
  | 'Appointments'
  | 'Available Timings'
  | 'My Patients'
  | 'Specialities & Services'
  | 'Reviews'
  | 'Accounts'
  | 'Invoices'
  | 'Payout Settings'
  | 'Messages'
  | 'Profile Settings'
  | 'Social Media'
type DashboardMetric = {
  label: string
  value: string | number
  icon: typeof CalendarCheck
  color: string
}

const initialAppointments: Appointment[] = [
  { id: 'APT0001', patient: 'Peter Hooser', initials: 'PH', doctor: 'Dr Edalin Hendry', specialty: 'Dentist', date: '2026-12-04', time: '10:45 AM', visitType: 'General Visit', status: 'Upcoming', color: 'bg-[#ffe94d]' },
  { id: 'APT0002', patient: 'Betsy Davis', initials: 'BD', doctor: 'Dr Edalin Hendry', specialty: 'Dentist', date: '2026-12-05', time: '11:50 AM', visitType: 'General Visit', status: 'Upcoming', color: 'bg-[#f3c9ae]' },
  { id: 'APT0003', patient: 'Joe Ramos', initials: 'JR', doctor: 'Dr Edalin Hendry', specialty: 'Dentist', date: '2026-12-06', time: '09:30 AM', visitType: 'General Visit', status: 'Upcoming', color: 'bg-[#eab38c]' },
  { id: 'APT0004', patient: 'Sue Hankins', initials: 'SH', doctor: 'Dr Edalin Hendry', specialty: 'Dentist', date: '2026-12-07', time: '12:20 PM', visitType: 'Follow-up Visit', status: 'Upcoming', color: 'bg-[#d4dfeb]' },
  { id: 'APT0005', patient: 'Shawn John', initials: 'SJ', doctor: 'Dr Edalin Hendry', specialty: 'Dentist', date: '2026-12-08', time: '11:30 AM', visitType: 'General Visit', status: 'Upcoming', color: 'bg-[#f2c553]' },
  { id: 'APT0006', patient: 'Waylon Bailey', initials: 'WB', doctor: 'Dr Edalin Hendry', specialty: 'Dentist', date: '2026-12-10', time: '10:20 AM', visitType: 'Consultation', status: 'Upcoming', color: 'bg-[#c6d9cd]' },
  { id: 'APT0007', patient: 'Betty Kim', initials: 'BK', doctor: 'Dr Edalin Hendry', specialty: 'Dentist', date: '2026-11-18', time: '10:20 AM', visitType: 'General Visit', status: 'Completed', color: 'bg-[#f2b1ad]' },
  { id: 'APT0008', patient: 'Wilma Gilbert', initials: 'WG', doctor: 'Dr Edalin Hendry', specialty: 'Dentist', date: '2026-11-14', time: '08:10 AM', visitType: 'Follow-up Visit', status: 'Completed', color: 'bg-[#c5d5df]' },
  { id: 'APT0009', patient: 'Darrell Tan', initials: 'DT', doctor: 'Dr Edalin Hendry', specialty: 'Dentist', date: '2026-10-08', time: '06:00 PM', visitType: 'General Visit', status: 'Cancelled', color: 'bg-[#e6c45f]' },
  { id: 'APT0010', patient: 'Mila Gordon', initials: 'MG', doctor: 'Dr Edalin Hendry', specialty: 'Dentist', date: '2026-12-11', time: '02:15 PM', visitType: 'Consultation', status: 'Requested', color: 'bg-[#e4d7f0]' },
]

const sidebarItems: { label: AppointmentPage; icon: typeof Home }[] = [
  { label: 'Dashboard', icon: Home },
  { label: 'Requests', icon: CalendarClock },
  { label: 'Appointments', icon: CalendarCheck },
  { label: 'Available Timings', icon: Clock3 },
  { label: 'My Patients', icon: Users },
  { label: 'Specialities & Services', icon: BriefcaseMedical },
  { label: 'Reviews', icon: Star },
  { label: 'Accounts', icon: Wallet },
  { label: 'Invoices', icon: FileText },
  { label: 'Payout Settings', icon: DollarSign },
  { label: 'Messages', icon: MessageCircle },
  { label: 'Profile Settings', icon: Settings },
  { label: 'Social Media', icon: Share2 },
]

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function formatAppointmentDate(date: string) {
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${date}T00:00:00`))
}

function AppointmentCard({
  appointment,
  onReschedule,
  onCancel,
  onComplete,
}: {
  appointment: Appointment
  onReschedule: () => void
  onCancel: () => void
  onComplete: () => void
}) {
  return (
    <article className="overflow-hidden rounded-lg border border-[#e5e8ec] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="p-3.5">
        <div className="flex items-center gap-2">
          <span className={`grid size-8 shrink-0 place-items-center rounded-md text-[9px] font-bold text-[#3d4c50] ${appointment.color}`}>{appointment.initials}</span>
          <div className="min-w-0 flex-1">
            <span className="text-[8px] font-semibold text-[#347fc2]">#{appointment.id}</span>
            <h3 className="m-0 truncate text-[11px] font-semibold text-[#313d43]">{appointment.patient}</h3>
          </div>
          <button className="grid size-7 place-items-center rounded-md text-[#89949a] hover:bg-[#f4f6f7]" aria-label={`More options for ${appointment.patient}`}><MoreHorizontal size={15} /></button>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 rounded-md bg-[#f5f6f8] px-2.5 py-2 text-[9px] text-[#556169]">
          <span className="flex items-center gap-1.5"><CalendarDays size={12} />{formatAppointmentDate(appointment.date)}</span>
          <span className="flex items-center gap-1.5"><Clock3 size={12} />{appointment.time}</span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[9px] text-[#7b878e]">{appointment.visitType}</span>
          <span className={`rounded-full px-2 py-1 text-[8px] font-semibold ${appointment.status === 'Upcoming' ? 'bg-[#e7f2ff] text-[#3679b3]' : appointment.status === 'Completed' ? 'bg-[#e9f6ec] text-[#388456]' : appointment.status === 'Requested' ? 'bg-[#fff4dd] text-[#a37724]' : 'bg-[#fceaea] text-[#ba5353]'}`}>{appointment.status}</span>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-[#edf0f2] px-3 py-2">
        {appointment.status === 'Upcoming' ? <>
          <div className="flex gap-1">
            <button onClick={onReschedule} className="grid size-7 place-items-center rounded-full bg-[#f3f5f7] text-[#64727a] hover:bg-[#e9eef2]" aria-label={`Reschedule ${appointment.patient}`} title="Reschedule"><CalendarClock size={12} /></button>
            <button onClick={onCancel} className="grid size-7 place-items-center rounded-full bg-[#f3f5f7] text-[#64727a] hover:bg-[#fdeaea] hover:text-[#bd5050]" aria-label={`Cancel ${appointment.patient}`} title="Cancel"><CalendarX size={12} /></button>
            <button onClick={onComplete} className="grid size-7 place-items-center rounded-full bg-[#f3f5f7] text-[#64727a] hover:bg-[#e7f6ed] hover:text-[#328455]" aria-label={`Mark ${appointment.patient} complete`} title="Complete"><Check size={12} /></button>
          </div>
          <button onClick={onComplete} className="rounded-full border border-[#e2e6e9] px-2.5 py-1 text-[8px] font-medium text-[#46535a] transition hover:border-[#267abe] hover:text-[#267abe]">Start Now</button>
        </> : <span className="text-[8px] text-[#8b969c]">{appointment.doctor}</span>}
      </div>
    </article>
  )
}

function AppointmentManagement({
  onBack,
  onPatients,
  onPharmacy,
  onLaboratory,
  onMedicalRecords,
  onBilling,
  onReports,
}: {
  onBack: () => void
  onPatients: () => void
  onPharmacy: () => void
  onLaboratory: () => void
  onMedicalRecords: () => void
  onBilling: () => void
  onReports: () => void
}) {
  const [appointments, setAppointments] = useState(isLocalDemoMode ? initialAppointments : [])
  const [patientOptions, setPatientOptions] = useState<Array<{ id: number; name: string }>>([])
  const [doctorOptions, setDoctorOptions] = useState<Array<{ id: number; name: string; specialty: string }>>([])
  const [activePage, setActivePage] = useState<AppointmentPage>('Appointments')
  const [statusTab, setStatusTab] = useState<'Upcoming' | 'Cancelled' | 'Completed'>('Upcoming')
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [view, setView] = useState<'Grid' | 'List'>('Grid')
  const [modal, setModal] = useState<{ kind: 'Book' } | { kind: 'Reschedule'; appointment: Appointment } | null>(null)
  const [availableDays, setAvailableDays] = useState<Record<string, boolean>>({
    Monday: true, Tuesday: true, Wednesday: true, Thursday: true, Friday: true, Saturday: false, Sunday: false,
  })
  const [availabilitySaved, setAvailabilitySaved] = useState(false)
  const [notice, setNotice] = useState('')

  function toAppointment(row: ApiAppointment): Appointment {
    const status = row.status === 'requested' ? 'Requested'
      : row.status === 'cancelled' || row.status === 'no_show' ? 'Cancelled'
        : row.status === 'completed' ? 'Completed'
          : 'Upcoming'
    const patient = `${row.patientFirstName ?? ''} ${row.patientLastName ?? ''}`.trim()
    return {
      id: row.appointmentNumber,
      recordId: row.id,
      patient,
      initials: patient.split(/\s+/).map((part) => part[0] ?? '').join('').slice(0, 2).toUpperCase(),
      doctor: `Dr. ${row.doctorFirstName ?? ''} ${row.doctorLastName ?? ''}`.trim(),
      specialty: row.specialization ?? '',
      date: row.scheduledAt.slice(0, 10),
      time: new Date(row.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      visitType: row.visitType,
      status,
      color: 'bg-[#d7e8f4]',
    }
  }

  useEffect(() => {
    Promise.all([
      appointmentService.list({ limit: 100 }),
      patientService.list({ limit: 100 }),
      doctorService.list({ limit: 100, availability: 'available' }),
    ]).then(([appointmentRows, patients, doctors]) => {
      setAppointments(appointmentRows.map(toAppointment))
      setPatientOptions(patients.map((patient) => ({
        id: patient.id,
        name: `${patient.firstName} ${patient.lastName}`.trim(),
      })))
      setDoctorOptions(doctors.map((doctor) => ({
        id: doctor.id,
        name: `Dr. ${doctor.firstName} ${doctor.lastName}`.trim(),
        specialty: doctor.specialization,
      })))
    }).catch((error: unknown) => {
      showNotice(error instanceof Error ? error.message : 'Could not load appointment data.')
    })
  }, [])

  const matchingAppointments = useMemo(() => appointments.filter((appointment) => {
    const matchesText = `${appointment.id} ${appointment.patient} ${appointment.doctor} ${appointment.specialty}`.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = activePage === 'Dashboard' || activePage === 'Requests' ? true : appointment.status === statusTab
    const matchesDate = !dateFilter || appointment.date === dateFilter
    return matchesText && matchesStatus && matchesDate
  }), [activePage, appointments, dateFilter, search, statusTab])

  const upcomingCount = appointments.filter((appointment) => appointment.status === 'Upcoming').length
  const requestCount = appointments.filter((appointment) => appointment.status === 'Requested').length
  const dashboardMetrics: DashboardMetric[] = [
    { label: 'Upcoming appointments', value: upcomingCount, icon: CalendarCheck, color: 'text-[#3478f6] bg-[#e9f0ff]' },
    { label: 'Requests', value: requestCount, icon: CalendarClock, color: 'text-[#db8942] bg-[#fff3e5]' },
    { label: 'My patients', value: new Set(appointments.map((appointment) => appointment.patient)).size, icon: Users, color: 'text-[#27977c] bg-[#e5f5ee]' },
    { label: 'Average rating', value: '4.9', icon: Star, color: 'text-[#d59a2c] bg-[#fff5dd]' },
  ]

  function showNotice(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  async function bookAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const patient = String(formData.get('patient'))
    const patientOption = patientOptions.find((option) => option.name.toLowerCase() === patient.trim().toLowerCase())
    const doctorName = String(formData.get('doctor'))
    const doctor = doctorOptions.find((option) => option.name === doctorName)
    if (!patientOption || !doctor) {
      showNotice('Choose a registered patient and active doctor from the directory.')
      return
    }
    try {
      const saved = await appointmentService.create({
        patientId: patientOption.id,
        doctorId: doctor.id,
        scheduledAt: `${String(formData.get('date'))}T${String(formData.get('time'))}:00`,
        visitType: String(formData.get('visitType')),
      })
      setAppointments((current) => [toAppointment(saved), ...current])
      setModal(null)
      setActivePage('Appointments')
      setStatusTab('Upcoming')
      showNotice(`Appointment booked for ${patient}.`)
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not book appointment.')
    }
  }

  async function rescheduleAppointment(event: FormEvent<HTMLFormElement>, appointment: Appointment) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    if (!appointment.recordId) return
    try {
      const moved = await appointmentService.reschedule(
        appointment.recordId,
        `${String(formData.get('date'))}T${String(formData.get('time'))}:00`,
      )
      setAppointments((current) => [toAppointment(moved), ...current.filter((item) => item.id !== appointment.id)])
      setModal(null)
      setStatusTab('Upcoming')
      showNotice('Appointment rescheduled.')
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not reschedule appointment.')
    }
  }

  async function changeStatus(appointment: Appointment, status: AppointmentStatus) {
    if (!appointment.recordId) return
    try {
      const apiStatus = status === 'Upcoming' ? 'scheduled'
        : status === 'Cancelled' ? 'cancelled'
          : status === 'Completed' ? 'completed'
            : 'requested'
      await appointmentService.changeStatus(appointment.recordId, apiStatus)
      setAppointments((current) => current.map((item) => item.id === appointment.id ? { ...item, status } : item))
      if (status === 'Cancelled') showNotice('Appointment cancelled.')
      if (status === 'Completed') showNotice('Appointment marked as completed.')
      if (status === 'Upcoming') showNotice('Appointment request accepted.')
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not update appointment.')
    }
  }

  function activateModule(module: string) {
    if (module === 'Home') {
      onBack()
      return
    }
    if (module === 'Patients') {
      onPatients()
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
    if (module === 'Records') {
      onMedicalRecords()
      return
    }
    if (module === 'Billing') {
      onBilling()
      return
    }
    if (module === 'Reports') {
      onReports()
      return
    }
    setActivePage(module === 'Appointments' ? 'Appointments' : module === 'Doctors' ? 'Profile Settings' : 'Dashboard')
  }

  function submitAvailability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAvailabilitySaved(true)
    showNotice('Availability updated.')
  }

  const pageDescription: Record<AppointmentPage, string> = {
    Dashboard: 'Your daily clinical overview and schedule.',
    Requests: 'Review appointment requests and respond to patients.',
    Appointments: 'Manage bookings, cancellations and rescheduling.',
    'Available Timings': 'Set your working hours and appointment slots.',
    'My Patients': 'Patients connected to your appointments.',
    'Specialities & Services': 'Manage your services and consultation types.',
    Reviews: 'Patient feedback and ratings.',
    Accounts: 'Earnings and account summary.',
    Invoices: 'Invoice history for patient consultations.',
    'Payout Settings': 'Manage payment and payout preferences.',
    Messages: 'Recent conversations with patients.',
    'Profile Settings': 'Update your professional profile.',
    'Social Media': 'Manage public profile links.',
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc] font-sans text-[#26323a]">
      <header className="fixed inset-x-0 top-0 z-30 flex h-[64px] items-center justify-between border-b border-[#e9ecf0] bg-white px-4 sm:px-7">
        <button onClick={onBack} className="text-[18px] font-extrabold tracking-tight text-[#2786d9]" aria-label="Return to hospital dashboard">DOCCURE</button>
        <nav className="hidden items-center gap-5 lg:flex" aria-label="Main site navigation">
          {[
            ['Home', 'Home'],
            ['Doctors', 'Doctors'],
            ['Patients', 'Patients'],
            ['Pharmacy', 'Pharmacy'],
            ['Lab', 'Lab'],
            ['Records', 'Records'],
            ['Billing', 'Billing'],
            ['Reports', 'Reports'],
            ['Admin', 'Home'],
          ].map(([label, target]) => (
            <button key={label} onClick={() => activateModule(target)} className="flex items-center gap-1 text-[9px] font-medium text-[#526069] transition hover:text-[#287fc4]">{label}<ChevronDown size={10} /></button>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <label className="hidden h-8 w-40 items-center gap-2 rounded-full border border-[#edf0f2] px-3 text-[#7e8a91] md:flex"><span className="sr-only">Search appointments</span><Search size={13} /><input value={search} onChange={(event) => setSearch(event.target.value)} className="min-w-0 flex-1 bg-transparent text-[9px] outline-none placeholder:text-[#9aa4aa]" placeholder="Search..." /></label>
          <button className="grid size-8 place-items-center rounded-full text-[#65727a] hover:bg-[#f4f6f8]" aria-label="Notifications"><Bell size={15} /></button>
          <span className="grid size-8 place-items-center rounded-full border-2 border-white bg-gradient-to-br from-[#70c9a1] to-[#138365] text-[9px] font-bold text-white shadow">EH</span>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-16 z-20 hidden w-[226px] flex-col overflow-y-auto border-r border-[#e7ebef] bg-white px-3 py-4 lg:flex">
        <div className="mb-4 overflow-hidden rounded-lg border border-[#e6ebef]">
          <div className="h-[52px] bg-gradient-to-r from-[#2f6dff] to-[#3c91f8]" />
          <div className="px-3 pb-3">
            <span className="-mt-5 grid size-11 place-items-center rounded-full border-2 border-white bg-[#e7ecf6] text-[10px] font-bold text-[#4c5a65] shadow-sm">EH</span>
            <h2 className="mb-0 mt-2 text-[10px] font-semibold text-[#354148]">Dr Edalin Hendry <span className="text-[#23a475]">●</span></h2>
            <p className="mb-0 mt-1 text-[8px] text-[#75828a]">BDS, MDS - Oral Surgery</p>
            <span className="mt-2 inline-flex rounded-full border border-[#bca3ff] px-2 py-0.5 text-[8px] font-medium text-[#7854c8]">Dentist</span>
          </div>
        </div>
        <nav className="flex flex-col gap-0.5" aria-label="Doctor workspace">
          {sidebarItems.map(({ label, icon: Icon }) => (
            <button key={label} onClick={() => setActivePage(label)} aria-current={activePage === label ? 'page' : undefined} className={`flex min-h-[32px] items-center gap-2.5 rounded-md px-2.5 text-left text-[9px] transition ${activePage === label ? 'bg-[#3478f6] font-semibold text-white shadow-sm shadow-blue-200' : 'text-[#58656d] hover:bg-[#f2f5f8] hover:text-[#2e3b43]'}`}>
              <Icon size={12} />{label}
              {label === 'Requests' && requestCount > 0 && <span className="ml-auto grid size-4 place-items-center rounded-full bg-[#ed7d45] text-[8px] font-semibold text-white">{requestCount}</span>}
            </button>
          ))}
        </nav>
        <div className="mb-3 mt-4 border-t border-[#edf0f2] pt-3">
          <span className="px-2 text-[8px] font-semibold uppercase tracking-wide text-[#a0a9ae]">Hospital modules</span>
          <div className="mt-1 flex flex-col gap-0.5">
            {[
              ['Patients', Users],
              ['Pharmacy', Pill],
              ['Lab', FlaskConical],
              ['Records', FileText],
              ['Billing', CreditCard],
              ['Reports', FileText],
            ].map(([label, Icon]) => {
              const ModuleIcon = Icon
              return <button key={String(label)} onClick={() => activateModule(String(label))} className="flex h-8 items-center gap-2.5 rounded-md px-2.5 text-left text-[9px] text-[#66737b] hover:bg-[#f2f5f8]"><ModuleIcon size={12} />{String(label)}</button>
            })}
          </div>
        </div>
        <button onClick={onBack} className="mt-auto flex items-center gap-2 rounded-md border border-[#e4e9ed] px-2.5 py-2 text-left text-[9px] text-[#748087] hover:bg-[#f5f7f9]"><ArrowLeft size={12} />Hospital Dashboard</button>
      </aside>

      <nav className="fixed inset-x-0 top-16 z-20 flex gap-1 overflow-x-auto border-b border-[#e7ebef] bg-white px-2 py-1.5 lg:hidden" aria-label="Doctor workspace">
        {sidebarItems.map(({ label, icon: Icon }) => (
          <button key={label} onClick={() => setActivePage(label)} className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] ${activePage === label ? 'bg-[#3478f6] font-semibold text-white' : 'text-[#58656d] hover:bg-[#f2f5f8]'}`}><Icon size={12} />{label}</button>
        ))}
        <button onClick={onPatients} className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] text-[#58656d] hover:bg-[#f2f5f8]"><Users size={12} />Patients</button>
        <button onClick={onPharmacy} className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] text-[#58656d] hover:bg-[#f2f5f8]"><Pill size={12} />Pharmacy</button>
        <button onClick={onLaboratory} className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] text-[#58656d] hover:bg-[#f2f5f8]"><FlaskConical size={12} />Lab</button>
        <button onClick={onMedicalRecords} className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] text-[#58656d] hover:bg-[#f2f5f8]"><FileText size={12} />Records</button>
        <button onClick={onBilling} className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] text-[#58656d] hover:bg-[#f2f5f8]"><CreditCard size={12} />Billing</button>
        <button onClick={onReports} className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-[9px] text-[#58656d] hover:bg-[#f2f5f8]"><FileText size={12} />Reports</button>
      </nav>

      <main className="min-h-screen px-4 pb-8 pt-[116px] sm:px-6 lg:ml-[226px] lg:px-7 lg:pt-[82px]">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[9px] text-[#78858c]"><Home size={11} className="text-[#3590ce]" /><span>/</span><span>Doctor</span><span>/</span><span>{activePage}</span></div>
            <h1 className="m-0 text-[22px] font-bold tracking-tight text-[#1f2c34]">{activePage}</h1>
            <p className="mb-0 mt-1 text-[10px] text-[#879198]">{pageDescription[activePage]}</p>
          </div>
          <div className="flex items-center gap-2">
            {(activePage === 'Appointments' || activePage === 'Dashboard') && <button onClick={() => setModal({ kind: 'Book' })} className="flex items-center gap-1.5 rounded-md bg-[#3478f6] px-3 py-2.5 text-[9px] font-semibold text-white shadow-sm transition hover:bg-[#2865d8]"><Plus size={13} />Book Appointment</button>}
          </div>
        </div>

        {activePage === 'Appointments' && (
          <>
            <section className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8ecf0] pb-3">
              <div>
                <h2 className="m-0 text-[13px] font-semibold text-[#344149]">Appointments</h2>
                <p className="mb-0 mt-1 text-[9px] text-[#8a959b]">{matchingAppointments.length} appointments shown</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="flex h-8 items-center gap-1.5 rounded-md border border-[#e4e9ed] bg-white px-2 text-[#819097]"><Search size={12} /><input value={search} onChange={(event) => setSearch(event.target.value)} className="w-24 bg-transparent text-[9px] text-[#46535a] outline-none placeholder:text-[#9ba5ab] sm:w-28" placeholder="Search" /></label>
                <label className="flex h-8 items-center gap-1.5 rounded-md border border-[#e4e9ed] bg-white px-2 text-[#819097]"><CalendarDays size={12} /><input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} className="w-[116px] bg-transparent text-[8px] text-[#59666d] outline-none" /></label>
                <select aria-label="Filter appointments by status" value={statusTab} onChange={(event) => setStatusTab(event.target.value as typeof statusTab)} className="h-8 rounded-md border border-[#e4e9ed] bg-white px-2 text-[9px] text-[#65727a] outline-none">
                  {(['Upcoming', 'Cancelled', 'Completed'] as const).map((status) => <option key={status}>{status}</option>)}
                </select>
                <button onClick={() => setView('Grid')} className={`grid size-8 place-items-center rounded-md ${view === 'Grid' ? 'bg-[#3478f6] text-white' : 'border border-[#e4e9ed] bg-white text-[#66737b]'}`} aria-label="Grid view"><Grid2X2 size={13} /></button>
                <button onClick={() => setView('List')} className={`grid size-8 place-items-center rounded-md ${view === 'List' ? 'bg-[#3478f6] text-white' : 'border border-[#e4e9ed] bg-white text-[#66737b]'}`} aria-label="List view"><List size={14} /></button>
              </div>
            </section>
            <div className="mb-4 flex gap-2 overflow-x-auto">
              {(['Upcoming', 'Cancelled', 'Completed'] as const).map((status) => (
                <button key={status} onClick={() => setStatusTab(status)} className={`flex shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-[9px] font-medium ${statusTab === status ? 'border-[#3478f6] bg-[#3478f6] text-white' : 'border-[#e4e9ed] bg-white text-[#617078] hover:bg-[#f7f9fb]'}`}>{status}<span className={`rounded-full px-1.5 py-0.5 text-[8px] ${statusTab === status ? 'bg-white/20' : 'bg-[#f0f3f5]'}`}>{appointments.filter((appointment) => appointment.status === status).length}</span></button>
              ))}
              <button onClick={() => { setDateFilter(''); setSearch(''); setStatusTab('Upcoming') }} className="ml-auto flex shrink-0 items-center gap-1 rounded-md border border-[#e4e9ed] bg-white px-3 py-2 text-[9px] text-[#65727a] hover:bg-[#f7f9fb]"><Filter size={11} />Reset filters</button>
            </div>
            <div className={view === 'Grid' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4' : 'flex flex-col gap-2'}>
              {matchingAppointments.map((appointment) => <AppointmentCard key={appointment.id} appointment={appointment} onReschedule={() => setModal({ kind: 'Reschedule', appointment })} onCancel={() => changeStatus(appointment, 'Cancelled')} onComplete={() => changeStatus(appointment, 'Completed')} />)}
            </div>
            {matchingAppointments.length === 0 && <div className="rounded-lg border border-dashed border-[#dfe5e9] bg-white px-4 py-12 text-center text-[10px] text-[#879198]">No appointments match these filters.</div>}
          </>
        )}

        {activePage === 'Requests' && (
          <section className="space-y-3">
            {appointments.filter((appointment) => appointment.status === 'Requested').map((appointment) => (
              <article key={appointment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e5e9ed] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className={`grid size-9 place-items-center rounded-full text-[9px] font-semibold text-[#46535a] ${appointment.color}`}>{appointment.initials}</span>
                  <div><span className="text-[8px] font-semibold text-[#3478f6]">#{appointment.id}</span><h2 className="mb-0 mt-0.5 text-[11px] font-semibold text-[#354148]">{appointment.patient} · {appointment.visitType}</h2><p className="mb-0 mt-1 text-[9px] text-[#859199]">{formatAppointmentDate(appointment.date)} at {appointment.time}</p></div>
                </div>
                <div className="flex gap-2"><button onClick={() => changeStatus(appointment, 'Cancelled')} className="rounded-md border border-[#e2e7ea] px-3 py-2 text-[9px] text-[#68757d] hover:bg-[#f5f7f8]">Decline</button><button onClick={() => changeStatus(appointment, 'Upcoming')} className="flex items-center gap-1 rounded-md bg-[#3478f6] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#2865d8]"><Check size={12} />Accept request</button></div>
              </article>
            ))}
            {requestCount === 0 && <div className="rounded-lg border border-dashed border-[#dfe5e9] bg-white px-4 py-12 text-center text-[10px] text-[#879198]">There are no pending appointment requests.</div>}
          </section>
        )}

        {activePage === 'Dashboard' && (
          <>
            <section className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
              {dashboardMetrics.map(({ label, value, icon: MetricIcon, color }) => (
                <article key={label} className="flex items-center justify-between rounded-lg border border-[#e5e9ed] bg-white p-4 shadow-sm"><div><span className="text-[9px] text-[#859199]">{label}</span><strong className="mt-1 block text-xl font-bold text-[#344149]">{String(value)}</strong></div><span className={`grid size-9 place-items-center rounded-lg ${color}`}><MetricIcon size={16} /></span></article>
              ))}
            </section>
            <div className="mb-3 flex items-center justify-between">
              <div><h2 className="m-0 text-[13px] font-semibold text-[#344149]">Today&apos;s schedule</h2><p className="mb-0 mt-1 text-[9px] text-[#89949a]">Your next appointments</p></div>
              <button onClick={() => setActivePage('Appointments')} className="text-[9px] font-semibold text-[#3478f6] hover:text-[#1e5cc0]">View all appointments →</button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{appointments.filter((appointment) => appointment.status === 'Upcoming').slice(0, 3).map((appointment) => <AppointmentCard key={appointment.id} appointment={appointment} onReschedule={() => setModal({ kind: 'Reschedule', appointment })} onCancel={() => changeStatus(appointment, 'Cancelled')} onComplete={() => changeStatus(appointment, 'Completed')} />)}</div>
          </>
        )}

        {activePage === 'Available Timings' && (
          <form onSubmit={submitAvailability} className="max-w-3xl rounded-lg border border-[#e5e9ed] bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4"><h2 className="m-0 text-[13px] font-semibold text-[#344149]">Weekly availability</h2><p className="mb-0 mt-1 text-[9px] text-[#89949a]">Choose working days and set appointment hours.</p></div>
            <div className="space-y-2">
              {weekDays.map((day) => (
                <div key={day} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-md bg-[#f7f9fb] px-3 py-2.5 sm:grid-cols-[1fr_150px_150px_auto]">
                  <label className="flex items-center gap-2 text-[10px] font-medium text-[#4e5b62]"><input type="checkbox" checked={availableDays[day]} onChange={(event) => setAvailableDays((current) => ({ ...current, [day]: event.target.checked }))} className="size-3.5 accent-[#3478f6]" />{day}</label>
                  <input aria-label={`${day} start time`} type="time" defaultValue="09:00" disabled={!availableDays[day]} className="h-8 rounded border border-[#e1e6e9] bg-white px-2 text-[9px] text-[#5b6870] disabled:opacity-40" />
                  <input aria-label={`${day} end time`} type="time" defaultValue="17:00" disabled={!availableDays[day]} className="h-8 rounded border border-[#e1e6e9] bg-white px-2 text-[9px] text-[#5b6870] disabled:opacity-40" />
                  <span className="hidden text-[8px] text-[#88949a] sm:block">{availableDays[day] ? 'Available' : 'Unavailable'}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3"><button type="submit" className="rounded-md bg-[#3478f6] px-4 py-2 text-[9px] font-semibold text-white hover:bg-[#2865d8]">Save availability</button>{availabilitySaved && <span className="text-[9px] text-[#318456]">Availability saved</span>}</div>
          </form>
        )}

        {activePage === 'My Patients' && (
          <section className="overflow-x-auto rounded-lg border border-[#e5e9ed] bg-white shadow-sm">
            <table className="w-full min-w-[600px] border-collapse text-left">
              <thead><tr className="bg-[#f8f9fb] text-[8px] uppercase tracking-wide text-[#879198]"><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Last Appointment</th><th className="px-4 py-3">Visit Type</th><th className="px-4 py-3">Status</th></tr></thead>
              <tbody>{Array.from(new Map(appointments.map((appointment) => [appointment.patient, appointment])).values()).map((appointment) => <tr key={appointment.id} className="border-t border-[#edf0f2] text-[9px]"><td className="px-4 py-3 font-medium text-[#46535a]">{appointment.patient}<span className="mt-1 block text-[#98a2a7]">#{appointment.id}</span></td><td className="px-4 py-3 text-[#66737b]">{formatAppointmentDate(appointment.date)}</td><td className="px-4 py-3 text-[#66737b]">{appointment.visitType}</td><td className="px-4 py-3 text-[#66737b]">{appointment.status}</td></tr>)}</tbody>
            </table>
          </section>
        )}

        {activePage === 'Specialities & Services' && (
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              ['Oral Surgery', 'Consultation · 30 min', '$85'],
              ['General Dentistry', 'General visit · 20 min', '$60'],
              ['Dental Check-up', 'Preventive care · 30 min', '$70'],
              ['Root Canal Consultation', 'Specialist visit · 45 min', '$120'],
              ['Follow-up Visit', 'Follow-up · 15 min', '$40'],
            ].map(([name, description, price]) => <article key={name} className="flex items-center justify-between rounded-lg border border-[#e5e9ed] bg-white p-4 shadow-sm"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-[#edf3ff] text-[#3478f6]"><Stethoscope size={15} /></span><div><h2 className="m-0 text-[10px] font-semibold text-[#3e4b52]">{name}</h2><p className="mb-0 mt-1 text-[8px] text-[#879198]">{description}</p></div></div><strong className="text-[10px] text-[#3f6fa5]">{price}</strong></article>)}
          </section>
        )}

        {activePage === 'Reviews' && (
          <section className="grid gap-3 md:grid-cols-2">
            {[
              ['Peter Hooser', 'Very professional and explained each step clearly.', '5.0', '2 days ago'],
              ['Betsy Davis', 'Quick appointment and a friendly team.', '4.8', '1 week ago'],
              ['Sue Hankins', 'Great follow-up care and communication.', '5.0', '2 weeks ago'],
            ].map(([patient, review, rating, date]) => <article key={patient} className="rounded-lg border border-[#e5e9ed] bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><strong className="text-[10px] text-[#3e4b52]">{patient}</strong><span className="flex items-center gap-1 text-[9px] font-semibold text-[#ca9229]"><Star size={11} fill="currentColor" />{rating}</span></div><p className="mb-0 mt-3 text-[10px] leading-relaxed text-[#6d7980]">&ldquo;{review}&rdquo;</p><span className="mt-3 block text-[8px] text-[#9aa3a8]">{date}</span></article>)}
          </section>
        )}

        {activePage === 'Accounts' && (
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              ['Consultation earnings', '$4,850', 'This month'],
              ['Pending payout', '$1,240', 'Available for withdrawal'],
              ['Completed visits', appointments.filter((appointment) => appointment.status === 'Completed').length, 'This month'],
            ].map(([label, value, note]) => <article key={String(label)} className="rounded-lg border border-[#e5e9ed] bg-white p-4 shadow-sm"><span className="text-[9px] text-[#879198]">{label}</span><strong className="mt-2 block text-xl font-bold text-[#344149]">{String(value)}</strong><span className="mt-1 block text-[8px] text-[#89949a]">{note}</span></article>)}
          </section>
        )}

        {activePage === 'Invoices' && (
          <section className="overflow-x-auto rounded-lg border border-[#e5e9ed] bg-white shadow-sm">
            <table className="w-full min-w-[580px] border-collapse text-left">
              <thead><tr className="bg-[#f8f9fb] text-[8px] uppercase tracking-wide text-[#879198]"><th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th></tr></thead>
              <tbody>{appointments.filter((appointment) => appointment.status !== 'Cancelled').map((appointment, index) => <tr key={appointment.id} className="border-t border-[#edf0f2] text-[9px]"><td className="px-4 py-3 font-medium text-[#3f6fa5]">INV-{String(3100 + index)}</td><td className="px-4 py-3 text-[#536169]">{appointment.patient}</td><td className="px-4 py-3 text-[#66737b]">{formatAppointmentDate(appointment.date)}</td><td className="px-4 py-3 text-[#536169]">$85.00</td><td className="px-4 py-3 text-[#388456]">Issued</td></tr>)}</tbody>
            </table>
          </section>
        )}

        {activePage === 'Payout Settings' && (
          <form onSubmit={(event) => { event.preventDefault(); showNotice('Payout settings saved.') }} className="max-w-2xl rounded-lg border border-[#e5e9ed] bg-white p-4 shadow-sm sm:p-5">
            <h2 className="m-0 text-[12px] font-semibold text-[#39464d]">Payout preferences</h2>
            <p className="mb-4 mt-1 text-[9px] text-[#879198]">Choose where consultation earnings should be deposited.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-[9px] text-[#65727a]">Account holder<input required defaultValue="Edalin Hendry" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[10px] outline-none focus:border-[#80aef5]" /></label>
              <label className="grid gap-1 text-[9px] text-[#65727a]">Bank name<input required className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[10px] outline-none focus:border-[#80aef5]" placeholder="Enter bank name" /></label>
              <label className="grid gap-1 text-[9px] text-[#65727a]">Account number<input required className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[10px] outline-none focus:border-[#80aef5]" placeholder="Enter account number" /></label>
              <label className="grid gap-1 text-[9px] text-[#65727a]">Routing number<input required className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[10px] outline-none focus:border-[#80aef5]" placeholder="Enter routing number" /></label>
            </div>
            <button type="submit" className="mt-4 rounded-md bg-[#3478f6] px-3.5 py-2 text-[9px] font-semibold text-white hover:bg-[#2865d8]">Save payout settings</button>
          </form>
        )}

        {activePage === 'Messages' && (
          <section className="max-w-2xl divide-y divide-[#edf0f2] rounded-lg border border-[#e5e9ed] bg-white shadow-sm">
            {[
              ['Peter Hooser', 'Could I move my appointment to the afternoon?', '10:42 AM'],
              ['Betsy Davis', 'Thank you for confirming my visit.', 'Yesterday'],
              ['Sue Hankins', 'I have a question about my follow-up.', 'Monday'],
            ].map(([patient, message, time]) => <button key={patient} onClick={() => showNotice(`Reply to ${patient} from your secure messaging system.`)} className="flex w-full items-center gap-3 p-4 text-left hover:bg-[#fafbfd]"><span className="grid size-9 place-items-center rounded-full bg-[#e8eefb] text-[9px] font-semibold text-[#526db0]">{patient.split(' ').map((word) => word[0]).join('')}</span><span className="min-w-0 flex-1"><strong className="block text-[10px] text-[#3e4b52]">{patient}</strong><small className="mt-1 block truncate text-[9px] text-[#7d898f]">{message}</small></span><span className="text-[8px] text-[#98a2a8]">{time}</span></button>)}
          </section>
        )}

        {activePage === 'Profile Settings' && (
          <form onSubmit={(event) => { event.preventDefault(); showNotice('Profile settings saved.') }} className="max-w-2xl rounded-lg border border-[#e5e9ed] bg-white p-4 shadow-sm sm:p-5">
            <h2 className="m-0 text-[12px] font-semibold text-[#39464d]">Professional profile</h2>
            <p className="mb-4 mt-1 text-[9px] text-[#879198]">Keep your clinical profile and contact details up to date.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-[9px] text-[#65727a]">Name<input required defaultValue="Dr Edalin Hendry" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[10px] outline-none focus:border-[#80aef5]" /></label>
              <label className="grid gap-1 text-[9px] text-[#65727a]">Specialty<input required defaultValue="Oral Surgery" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[10px] outline-none focus:border-[#80aef5]" /></label>
              <label className="grid gap-1 text-[9px] text-[#65727a]">Email<input required type="email" defaultValue="edalin@example.com" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[10px] outline-none focus:border-[#80aef5]" /></label>
              <label className="grid gap-1 text-[9px] text-[#65727a]">Phone<input required type="tel" defaultValue="555 014 4802" className="h-9 rounded-md border border-[#e1e6e9] px-3 text-[10px] outline-none focus:border-[#80aef5]" /></label>
            </div>
            <button type="submit" className="mt-4 rounded-md bg-[#3478f6] px-3.5 py-2 text-[9px] font-semibold text-white hover:bg-[#2865d8]">Save profile</button>
          </form>
        )}

        {activePage === 'Social Media' && (
          <section className="grid gap-3 sm:grid-cols-2">
            {[
              { label: 'Instagram', url: 'https://instagram.com/' },
              { label: 'Facebook', url: 'https://facebook.com/' },
            ].map(({ label, url }) => (
              <article key={label} className="flex items-center gap-3 rounded-lg border border-[#e5e9ed] bg-white p-4 shadow-sm"><span className="grid size-9 place-items-center rounded-lg bg-[#eff3fa] text-[#4b6f9c]"><Share2 size={16} /></span><div className="min-w-0 flex-1"><strong className="block text-[10px] text-[#3e4b52]">{label}</strong><a href={url} target="_blank" rel="noreferrer" className="mt-1 block truncate text-[8px] text-[#397fc1]">{url}</a></div></article>
            ))}
          </section>
        )}
      </main>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#25354a]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setModal(null) }}>
          {modal.kind === 'Book' && (
            <form onSubmit={bookAppointment} className="w-full max-w-lg rounded-xl border border-[#e5e9ed] bg-white p-5 shadow-2xl sm:p-6">
              <div className="mb-4 flex items-start justify-between"><div><h2 className="m-0 text-base font-bold text-[#303c43]">Book Appointment</h2><p className="mb-0 mt-1 text-[10px] text-[#879198]">Schedule a patient visit with your clinic.</p></div><button type="button" onClick={() => setModal(null)} className="grid size-8 place-items-center rounded-md text-[#758188] hover:bg-[#f2f5f6]" aria-label="Close dialog"><X size={16} /></button></div>
              <div className="grid grid-cols-2 gap-3">
                <label className="col-span-2 grid gap-1 text-[9px] font-medium text-[#65727a]">Patient name<input required name="patient" className="h-9 rounded-md border border-[#e0e6e9] px-3 text-[10px] outline-none focus:border-[#80aef5]" placeholder="Enter patient name" /></label>
                <label className="grid gap-1 text-[9px] font-medium text-[#65727a]">Doctor<select name="doctor" required className="h-9 rounded-md border border-[#e0e6e9] bg-white px-2 text-[10px] outline-none">{doctorOptions.map((doctor) => <option key={doctor.id} value={doctor.name}>{doctor.name} · {doctor.specialty}</option>)}</select></label>
                <label className="grid gap-1 text-[9px] font-medium text-[#65727a]">Specialty<select name="specialty" className="h-9 rounded-md border border-[#e0e6e9] bg-white px-2 text-[10px] outline-none"><option>Dentist</option><option>Cardiology</option><option>General Practice</option><option>Orthopedics</option></select></label>
                <label className="grid gap-1 text-[9px] font-medium text-[#65727a]">Date<input required name="date" type="date" min={new Date().toISOString().slice(0, 10)} className="h-9 rounded-md border border-[#e0e6e9] px-2 text-[10px] outline-none focus:border-[#80aef5]" /></label>
                <label className="grid gap-1 text-[9px] font-medium text-[#65727a]">Time<input required name="time" type="time" className="h-9 rounded-md border border-[#e0e6e9] px-2 text-[10px] outline-none focus:border-[#80aef5]" /></label>
                <label className="col-span-2 grid gap-1 text-[9px] font-medium text-[#65727a]">Visit type<select name="visitType" className="h-9 rounded-md border border-[#e0e6e9] bg-white px-2 text-[10px] outline-none"><option>General Visit</option><option>Follow-up Visit</option><option>Consultation</option><option>Emergency</option></select></label>
              </div>
              <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="rounded-md border border-[#e0e6e9] px-3.5 py-2 text-[10px] text-[#68757d] hover:bg-[#f6f8f9]">Cancel</button><button type="submit" className="rounded-md bg-[#3478f6] px-3.5 py-2 text-[10px] font-semibold text-white hover:bg-[#2865d8]">Confirm Booking</button></div>
            </form>
          )}
          {modal.kind === 'Reschedule' && (
            <form onSubmit={(event) => rescheduleAppointment(event, modal.appointment)} className="w-full max-w-sm rounded-xl border border-[#e5e9ed] bg-white p-5 shadow-2xl">
              <div className="mb-4 flex items-start justify-between"><div><h2 className="m-0 text-sm font-bold text-[#303c43]">Reschedule Appointment</h2><p className="mb-0 mt-1 text-[9px] text-[#879198]">{modal.appointment.patient} · #{modal.appointment.id}</p></div><button type="button" onClick={() => setModal(null)} className="grid size-8 place-items-center rounded-md text-[#758188] hover:bg-[#f2f5f6]" aria-label="Close dialog"><X size={15} /></button></div>
              <div className="grid grid-cols-2 gap-3"><label className="grid gap-1 text-[9px] text-[#65727a]">New date<input required name="date" type="date" min={new Date().toISOString().slice(0, 10)} defaultValue={modal.appointment.date} className="h-9 rounded-md border border-[#e0e6e9] px-2 text-[10px] outline-none focus:border-[#80aef5]" /></label><label className="grid gap-1 text-[9px] text-[#65727a]">New time<input required name="time" type="time" defaultValue={modal.appointment.time} className="h-9 rounded-md border border-[#e0e6e9] px-2 text-[10px] outline-none focus:border-[#80aef5]" /></label></div>
              <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="rounded-md border border-[#e0e6e9] px-3 py-2 text-[9px] text-[#68757d] hover:bg-[#f6f8f9]">Cancel</button><button type="submit" className="rounded-md bg-[#3478f6] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#2865d8]">Save new time</button></div>
            </form>
          )}
        </div>
      )}

      {notice && <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-[calc(100vw-40px)] items-center gap-2 rounded-lg bg-[#263c5c] px-4 py-3 text-[10px] font-medium text-white shadow-xl">{notice}</div>}
    </div>
  )
}

export default AppointmentManagement
