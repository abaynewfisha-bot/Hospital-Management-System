import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import { nurseService, type Nurse as ApiNurse } from '../../services/nurseService'
import { isLocalDemoMode } from '../../services/api'
import { adminService, type AdminUser, type Department } from '../../services/adminService'
import { dashboardService, type DashboardSummary } from '../../services/dashboardService'
import {
  Activity,
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronsRight,
  Clock3,
  ClipboardPlus,
  CreditCard,
  DollarSign,
  Eye,
  FileText,
  FlaskConical,
  HeartPulse,
  Home,
  Mail,
  Menu,
  Moon,
  MoreHorizontal,
  Pill,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldPlus,
  Sun,
  Stethoscope,
  UserRound,
  UserRoundCheck,
  UserRoundPlus,
  Users,
  X,
} from 'lucide-react'
import LaboratoryDashboard from '../laboratory/LaboratoryDashboard'
import PatientManagement from '../patients/PatientManagement'
import AppointmentManagement from '../appointments/AppointmentManagement'
import MedicalRecordsDashboard from '../medical-records/MedicalRecordsDashboard'
import BillingDashboard from '../billing/BillingDashboard'
import ReportsDashboard from '../reports/ReportsDashboard'

const ReceptionistDashboard = lazy(() => import('../receptionist/ReceptionistDashboard'))
const PharmacyDashboard = lazy(() => import('../pharmacy/PharmacyDashboard'))
const DoctorDashboard = lazy(() => import('../nurse/NurseDashboard'))
const DoctorClinicalDashboard = lazy(() => import('../doctor/DoctorDashboard'))

const admissions = [21, 29, 69, 61, 38, 64, 46, 25, 65, 67, 63, 53, 39, 21, 63, 41, 37, 20, 52, 61, 63, 43, 29, 58, 21, 50, 42, 44, 22, 56, 50]
const appointmentTypes = [
  { label: 'General', value: 65, color: 'bg-[#6555ee]', height: 'h-[65%]' },
  { label: 'Cardiology', value: 59, color: 'bg-[#12bd89]', height: 'h-[59%]' },
  { label: 'Pediatrics', value: 80, color: 'bg-[#4388fa]', height: 'h-[80%]' },
  { label: 'Orthopedics', value: 81, color: 'bg-[#ffa20c]', height: 'h-[81%]' },
  { label: 'Dermatology', value: 56, color: 'bg-[#f34850]', height: 'h-[56%]' },
]

const sidebarItems = [
  { label: 'Overview', icon: Home, color: 'text-white' },
  { label: 'Patients', icon: Users, color: 'text-emerald-400' },
  { label: 'Reception', icon: UserRoundPlus, color: 'text-sky-400' },
  { label: 'Users', icon: Users, color: 'text-emerald-400' },
  { label: 'Doctor Dashboard', icon: Stethoscope, color: 'text-cyan-300' },
  { label: 'Doctors', icon: UserRoundCheck, color: 'text-blue-400' },
  { label: 'Staff', icon: UserRoundPlus, color: 'text-rose-400' },
  { label: 'Departments', icon: Building2, color: 'text-teal-400' },
  { label: 'Reports', icon: ChartNoAxesCombined, color: 'text-amber-300' },
  { label: 'System Settings', icon: Settings, color: 'text-violet-400' },
  { label: 'Appointments', icon: CalendarDays, color: 'text-orange-400' },
  { label: 'Billing', icon: FileText, color: 'text-cyan-300' },
  { label: 'Laboratory', icon: FlaskConical, color: 'text-teal-300' },
  { label: 'Pharmacy', icon: Pill, color: 'text-indigo-300' },
  { label: 'Records', icon: ClipboardPlus, color: 'text-sky-400' },
]

const adminModules = [
  { label: 'Users', description: 'Manage accounts and access roles', icon: Users, color: 'text-violet-300 bg-violet-500/15' },
  { label: 'Doctors', description: 'Doctor directory and availability', icon: UserRoundCheck, color: 'text-blue-300 bg-blue-500/15' },
  { label: 'Staff', description: 'Staff directory and availability', icon: UserRoundCheck, color: 'text-emerald-300 bg-emerald-500/15' },
  { label: 'Departments', description: 'Clinical units and services', icon: Building2, color: 'text-blue-300 bg-blue-500/15' },
  { label: 'Reports', description: 'Operational and financial insights', icon: ChartNoAxesCombined, color: 'text-orange-300 bg-orange-500/15' },
  { label: 'System settings', description: 'Configure your hospital workspace', icon: Settings, color: 'text-rose-300 bg-rose-500/15' },
]

type NurseAvailability = 'Available' | 'On leave' | 'Off duty'
type NurseShift = 'Day shift' | 'Evening shift' | 'Night shift'
type Nurse = {
  id: string
  recordId?: number
  name: string
  email: string
  phone: string
  department: string
  qualifications: string[]
  shift: NurseShift
  availability: NurseAvailability
  experience: string
}

function toNurse(row: ApiNurse): Nurse {
  const shift = row.shiftPeriod === 'night' ? 'Night shift' : row.shiftPeriod === 'evening' ? 'Evening shift' : 'Day shift'
  const availability = row.availability === 'on_leave' ? 'On leave' : row.availability === 'off_duty' ? 'Off duty' : 'Available'
  return {
    id: row.nurseCode,
    recordId: row.id,
    name: `${row.firstName} ${row.lastName}`,
    email: row.email,
    phone: row.phone ?? '',
    department: row.departmentName,
    qualifications: row.qualifications,
    shift,
    availability,
    experience: `${row.experienceYears} years`,
  }
}

const nurseDepartments = ['Emergency', 'Cardiology', 'Pediatrics', 'Surgery', 'Maternity', 'Intensive Care']
const initialNurses: Nurse[] = [
  { id: 'NS-1042', name: 'Sarah Johnson', email: 'sarah.johnson@astrocare.example', phone: '+1 (555) 014-2042', department: 'Emergency', qualifications: ['RN', 'BLS'], shift: 'Day shift', availability: 'Available', experience: '6 years' },
  { id: 'NS-1038', name: 'Michael Chan', email: 'michael.chan@astrocare.example', phone: '+1 (555) 014-1038', department: 'Cardiology', qualifications: ['BSN', 'ACLS'], shift: 'Night shift', availability: 'Available', experience: '9 years' },
  { id: 'NS-1031', name: 'Emily Davis', email: 'emily.davis@astrocare.example', phone: '+1 (555) 014-1031', department: 'Pediatrics', qualifications: ['RN', 'PALS'], shift: 'Evening shift', availability: 'On leave', experience: '4 years' },
  { id: 'NS-1027', name: 'James Wilson', email: 'james.wilson@astrocare.example', phone: '+1 (555) 014-1027', department: 'Surgery', qualifications: ['BSN', 'CNOR'], shift: 'Day shift', availability: 'Available', experience: '11 years' },
  { id: 'NS-1024', name: 'Maria Garcia', email: 'maria.garcia@astrocare.example', phone: '+1 (555) 014-1024', department: 'Maternity', qualifications: ['RN', 'RNC-OB'], shift: 'Night shift', availability: 'Off duty', experience: '7 years' },
  { id: 'NS-1019', name: 'Robert Taylor', email: 'robert.taylor@astrocare.example', phone: '+1 (555) 014-1019', department: 'Intensive Care', qualifications: ['BSN', 'CCRN'], shift: 'Evening shift', availability: 'Available', experience: '8 years' },
]

function makeLinePath(values: number[]) {
  const width = 620
  const height = 250
  return values.map((value, index) => {
    const x = (index / (values.length - 1)) * width
    const y = height - ((value - 20) / 50) * height
    return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
  }).join(' ')
}

function AdmissionsChart() {
  const line = makeLinePath(admissions)
  const area = `${line} L 620 250 L 0 250 Z`

  return (
    <section className="min-w-0 rounded-2xl border border-[#283244] bg-gradient-to-br from-[#1c2635] to-[#1b2432] p-4 shadow-xl shadow-black/10 sm:p-5" aria-labelledby="admissions-title">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 id="admissions-title" className="text-sm font-semibold text-slate-200">Patient Admissions</h2>
          <span className="mt-1 block text-[10px] text-slate-500">Last 30 days</span>
        </div>
        <button className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white" aria-label="Admissions chart options">
          <MoreHorizontal size={19} />
        </button>
      </div>
      <div className="mt-3 flex h-[235px] sm:h-[260px]">
        <div className="flex w-7 shrink-0 flex-col justify-between pb-7 pt-2 text-right text-[9px] text-slate-500" aria-hidden="true">
          {[70, 60, 50, 40, 30, 20].map((label) => <span key={label}>{label}</span>)}
        </div>
        <svg className="h-full w-[calc(100%-28px)] overflow-visible" viewBox="0 0 620 286" role="img" aria-label="Patient admissions fluctuated between 20 and 70 each day over the last 30 days">
          <defs>
            <linearGradient id="admissions-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#705fff" stopOpacity=".22" />
              <stop offset="100%" stopColor="#705fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 50, 100, 150, 200, 250].map((y) => (
            <line key={y} x1="0" x2="620" y1={y} y2={y} stroke="white" strokeOpacity=".12" strokeWidth="1" />
          ))}
          <path d={area} fill="url(#admissions-fill)" transform="translate(0 18)" />
          <path d={line} fill="none" stroke="#7466ff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" transform="translate(0 18)" />
          {admissions.map((value, index) => {
            const x = (index / (admissions.length - 1)) * 620
            const y = 250 - ((value - 20) / 50) * 250 + 18
            return index % 5 === 0 || index === admissions.length - 1
              ? <circle key={index} cx={x} cy={y} r="3" fill="#988eff" stroke="#252542" strokeWidth="2" />
              : null
          })}
          <g fill="#818da0" fontSize="10" textAnchor="middle" aria-hidden="true">
            {[1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29].map((day, index) => (
              <text key={day} x={(index / 14) * 620} y="282">{day}</text>
            ))}
          </g>
        </svg>
      </div>
    </section>
  )
}

function AppointmentChart() {
  return (
    <section className="min-w-0 rounded-2xl border border-[#283244] bg-gradient-to-br from-[#1c2635] to-[#1b2432] p-4 shadow-xl shadow-black/10 sm:p-5" aria-labelledby="appointments-title">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 id="appointments-title" className="text-sm font-semibold text-slate-200">Appointment Types</h2>
          <span className="mt-1 block text-[10px] text-slate-500">By department this month</span>
        </div>
        <button className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white" aria-label="Appointment chart options">
          <MoreHorizontal size={19} />
        </button>
      </div>
      <div className="mt-3 flex h-[235px] sm:h-[260px]" role="img" aria-label="Appointments by department: General 65, Cardiology 59, Pediatrics 80, Orthopedics 81, Dermatology 56">
        <div className="flex w-7 shrink-0 flex-col justify-between pb-8 pt-1 text-right text-[9px] text-slate-500" aria-hidden="true">
          {[90, 80, 70, 60, 50, 40, 30, 20, 10, 0].map((label) => <span key={label}>{label}</span>)}
        </div>
        <div className="relative mb-8 mt-1 flex min-w-0 flex-1 items-end justify-around">
          {['bottom-0', 'bottom-[10%]', 'bottom-[20%]', 'bottom-[30%]', 'bottom-[40%]', 'bottom-[50%]', 'bottom-[60%]', 'bottom-[70%]', 'bottom-[80%]', 'bottom-[90%]'].map((position) => (
            <span key={position} className={`absolute right-0 left-0 border-t border-white/10 ${position}`} />
          ))}
          <div className="absolute inset-0 flex items-end justify-around">
            {appointmentTypes.map(({ label, value, color, height }) => (
              <div className="group relative flex h-full w-[17%] flex-col items-center justify-end" key={label}>
                <span className="mb-1 text-[9px] text-slate-300 opacity-0 transition group-hover:opacity-100">{value}</span>
                <div className={`w-full max-w-[74px] rounded-t-sm shadow-lg shadow-black/15 transition group-hover:brightness-110 ${height} ${color}`} />
                <span className="absolute -bottom-7 whitespace-nowrap text-center text-[8px] text-slate-500 sm:text-[9px]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function AdminUsers({ onBack }: { onBack: () => void }) {
  const [search, setSearch] = useState('')
  const [users, setUsers] = useState<AdminUser[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    adminService.users({ limit: 100 })
      .then(setUsers)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Could not load user accounts.'))
  }, [])

  async function toggleUser(user: AdminUser) {
    try {
      const updated = await adminService.updateUser(user.id, { isActive: !user.isActive })
      setUsers((rows) => rows.map((row) => row.id === updated.id ? updated : row))
      setError('')
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not update the user account.')
    }
  }

  const filtered = users.filter((user) => `${user.firstName} ${user.lastName} ${user.email} ${user.role}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <main className="admin-theme-surface min-h-screen bg-[#070b14] px-5 py-6 text-slate-200">
      <div className="mx-auto max-w-6xl">
        <button onClick={onBack} className="mb-5 flex items-center gap-2 text-xs text-slate-400 hover:text-white"><ChevronsRight size={16} className="rotate-180" /> Back to overview</button>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div><h1 className="m-0 text-xl font-bold">User & Access Management</h1><p className="mt-1 text-xs text-slate-500">Control staff accounts and role access.</p></div>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users..." className="h-10 w-64 rounded-lg border border-[#273143] bg-[#121a27] px-3 text-xs outline-none focus:border-violet-500" />
        </div>
        {error && <p className="mb-3 rounded-lg border border-rose-900 bg-rose-950/40 p-3 text-xs text-rose-300" role="alert">{error}</p>}
        <section className="overflow-hidden rounded-xl border border-[#273143] bg-[#111925]">
          <div className="grid grid-cols-[1fr_1.5fr_1fr_100px_80px] gap-3 border-b border-[#273143] px-4 py-3 text-[9px] font-semibold uppercase text-slate-500">
            <span>Name</span><span>Email</span><span>Role</span><span>Status</span><span>Action</span>
          </div>
          {filtered.map((user) => (
            <div key={user.id} className="grid grid-cols-[1fr_1.5fr_1fr_100px_80px] items-center gap-3 border-b border-[#202938] px-4 py-3 text-xs last:border-0">
              <strong>{user.firstName} {user.lastName}</strong><span className="text-slate-400">{user.email}</span><span className="capitalize">{user.role.replaceAll('_', ' ')}</span>
              <span className={user.isActive ? 'text-emerald-400' : 'text-rose-400'}>{user.isActive ? 'Active' : 'Inactive'}</span>
              <button onClick={() => void toggleUser(user)} className="rounded-md border border-[#334155] px-2 py-1 text-[10px] hover:border-violet-500">
                {user.isActive ? 'Disable' : 'Enable'}
              </button>
            </div>
          ))}
          {filtered.length === 0 && <p className="p-6 text-center text-xs text-slate-500">No user accounts found.</p>}
        </section>
      </div>
    </main>
  )
}

function AdminDepartments({ onBack }: { onBack: () => void }) {
  const [departments, setDepartments] = useState<Department[]>([])
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    adminService.departments()
      .then(setDepartments)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Could not load departments.'))
  }, [])

  async function addDepartment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const saved = await adminService.createDepartment({ code: code.trim(), name: name.trim() })
      setDepartments((rows) => [...rows, saved])
      setError('')
      setCode('')
      setName('')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not add the department.')
    }
  }

  async function deactivateDepartment(department: Department) {
    try {
      await adminService.updateDepartment(department.id, { isActive: false })
      setDepartments((rows) => rows.filter((row) => row.id !== department.id))
      setError('')
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not deactivate the department.')
    }
  }

  return (
    <main className="admin-theme-surface min-h-screen bg-[#070b14] px-5 py-6 text-slate-200">
      <div className="mx-auto max-w-5xl">
        <button onClick={onBack} className="mb-5 flex items-center gap-2 text-xs text-slate-400 hover:text-white"><ChevronsRight size={16} className="rotate-180" /> Back to overview</button>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><h1 className="m-0 text-xl font-bold">Departments</h1><p className="mt-1 text-xs text-slate-500">Manage hospital clinical units and services.</p></div>
          <form onSubmit={(event) => void addDepartment(event)} className="flex flex-wrap gap-2">
            <input required value={code} onChange={(event) => setCode(event.target.value)} placeholder="Department code" maxLength={24} className="h-9 w-36 rounded-lg border border-[#273143] bg-[#121a27] px-3 text-xs uppercase outline-none" />
            <input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Department name" maxLength={100} className="h-9 w-44 rounded-lg border border-[#273143] bg-[#121a27] px-3 text-xs outline-none" />
            <button type="submit" className="rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white">Add</button>
          </form>
        </div>
        {error && <p className="mb-3 rounded-lg border border-rose-900 bg-rose-950/40 p-3 text-xs text-rose-300" role="alert">{error}</p>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((department) => (
            <article key={department.id} className="flex min-h-24 items-center justify-between rounded-xl border border-[#273143] bg-[#111925] p-4">
              <div><strong className="text-sm">{department.name}</strong><p className="mb-0 mt-1 text-[10px] text-slate-500">{department.code} · Active department</p></div>
              <button onClick={() => void deactivateDepartment(department)} aria-label={`Deactivate ${department.name}`} className="grid size-8 place-items-center rounded-md text-slate-500 hover:bg-rose-950/50 hover:text-rose-400"><X size={16} /></button>
            </article>
          ))}
          {departments.length === 0 && <p className="text-xs text-slate-500">No active departments found.</p>}
        </div>
      </div>
    </main>
  )
}

function AdminSystemSettings({ onBack }: { onBack: () => void }) {
  const [settings, setSettings] = useState({ notifications: true, maintenance: false, auditLogs: true, appointmentReminders: true })
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const options = [
    ['notifications', 'System notifications', 'Receive operational alerts in the admin portal'],
    ['maintenance', 'Maintenance mode', 'Temporarily restrict access for system maintenance'],
    ['auditLogs', 'Audit logging', 'Record administrative and clinical changes'],
    ['appointmentReminders', 'Appointment reminders', 'Send automated appointment reminders'],
  ] as const

  useEffect(() => {
    if (isLocalDemoMode) return
    adminService.settings()
      .then((rows) => {
        const values = new Map(rows.map((row) => [row.settingKey, row.settingValue]))
        const getBoolean = (key: string, fallback: boolean) => {
          const value = values.get(key)
          return typeof value === 'boolean' ? value : fallback
        }
        setSettings((current) => ({
          notifications: getBoolean('notifications', current.notifications),
          maintenance: getBoolean('maintenance', current.maintenance),
          auditLogs: getBoolean('auditLogs', current.auditLogs),
          appointmentReminders: getBoolean('appointmentReminders', current.appointmentReminders),
        }))
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Could not load system settings.'))
  }, [])

  async function saveSettings() {
    if (isLocalDemoMode) {
      setSaved(true)
      return
    }
    try {
      await Promise.all(Object.entries(settings).map(([key, value]) => adminService.updateSetting(key, value)))
      setError('')
      setSaved(true)
    } catch (saveError) {
      setSaved(false)
      setError(saveError instanceof Error ? saveError.message : 'Could not save system settings.')
    }
  }

  return (
    <main className="admin-theme-surface min-h-screen bg-[#070b14] px-5 py-6 text-slate-200">
      <div className="mx-auto max-w-4xl">
        <button onClick={onBack} className="mb-5 flex items-center gap-2 text-xs text-slate-400 hover:text-white"><ChevronsRight size={16} className="rotate-180" /> Back to overview</button>
        <h1 className="m-0 text-xl font-bold">System Settings</h1>
        <p className="mt-1 text-xs text-slate-500">Configure global hospital workspace behavior.</p>
        <section className="mt-5 overflow-hidden rounded-xl border border-[#273143] bg-[#111925]">
          {options.map(([key, title, description]) => (
            <label key={key} className="flex items-center justify-between gap-4 border-b border-[#202938] px-4 py-4 last:border-0">
              <span><strong className="block text-sm">{title}</strong><small className="mt-1 block text-[10px] text-slate-500">{description}</small></span>
              <input type="checkbox" checked={settings[key]} onChange={(event) => { setSettings((rows) => ({ ...rows, [key]: event.target.checked })); setSaved(false) }} className="size-4 accent-violet-500" />
            </label>
          ))}
        </section>
        {error && <p className="mt-3 rounded-lg border border-rose-900 bg-rose-950/40 p-3 text-xs text-rose-300" role="alert">{error}</p>}
        <div className="mt-4 flex items-center gap-3">
          <button onClick={() => void saveSettings()} className="h-9 rounded-lg bg-violet-600 px-4 text-xs font-semibold text-white">Save settings</button>
          {saved && <span className="text-xs text-emerald-400" role="status">Settings saved.</span>}
        </div>
      </div>
    </main>
  )
}

function NurseManagement({ onBack }: { onBack: () => void }) {
  const [nurses, setNurses] = useState(isLocalDemoMode ? initialNurses : [])
  const [search, setSearch] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('All nurses')
  const [editingNurse, setEditingNurse] = useState<Nurse | null>(null)
  const [selectedNurseId, setSelectedNurseId] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    nurseService.list({ limit: 100 })
      .then((rows) => setNurses(rows.map(toNurse)))
      .catch((error: unknown) => setFormError(error instanceof Error ? error.message : 'Could not load nurse records.'))
  }, [])

  const filteredNurses = nurses.filter((nurse) => {
    const searchableText = `${nurse.name} ${nurse.id} ${nurse.department} ${nurse.qualifications.join(' ')}`
    return searchableText.toLowerCase().includes(search.toLowerCase())
      && (availabilityFilter === 'All nurses' || nurse.availability === availabilityFilter)
  })
  const selectedNurse = nurses.find((nurse) => nurse.id === selectedNurseId)
  const availableCount = nurses.filter((nurse) => nurse.availability === 'Available').length
  const nightShiftCount = nurses.filter((nurse) => nurse.shift === 'Night shift').length
  const leaveCount = nurses.filter((nurse) => nurse.availability === 'On leave').length

  async function updateNurse(nurseId: string, updates: Partial<Nurse>) {
    const currentNurse = nurses.find((nurse) => nurse.id === nurseId)
    if (!currentNurse?.recordId) {
      setFormError('Live nurse data is required before updating this record.')
      return
    }
    try {
      await nurseService.update(currentNurse.recordId, {
        department: updates.department ?? currentNurse.department,
        shiftPeriod: (updates.shift ?? currentNurse.shift).toLowerCase().replace(/ shift$/, ''),
        availability: (updates.availability ?? currentNurse.availability).toLowerCase().replaceAll(' ', '_'),
      })
      setNurses((current) => current.map((nurse) => nurse.id === nurseId ? { ...nurse, ...updates } : nurse))
      setFormError('')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not update nurse.')
    }
  }

  function openNurseForm(nurse?: Nurse) {
    setEditingNurse(nurse ?? null)
    setFormError('')
    setFormOpen(true)
  }

  async function saveNurse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const qualifications = String(formData.get('qualifications'))
      .split(',')
      .map((qualification) => qualification.trim())
      .filter(Boolean)
    const nurseName = String(formData.get('name')).trim()
    if (!nurseName || qualifications.length === 0) {
      setFormError('Enter the nurse’s name and at least one qualification.')
      return
    }

    const [firstName, ...lastParts] = nurseName.split(/\s+/)
    const lastName = lastParts.join(' ') || firstName
    const experience = Number.parseInt(String(formData.get('experience')), 10) || 0
    const shiftPeriod = String(formData.get('shift')).toLowerCase().replace(/ shift$/, '')
    const availability = String(formData.get('availability')).toLowerCase().replaceAll(' ', '_')
    setFormError('')
    try {
      if (editingNurse?.recordId) {
        await nurseService.update(editingNurse.recordId, {
          firstName,
          lastName,
          email: String(formData.get('email')).trim(),
          phone: String(formData.get('phone')).trim(),
          department: String(formData.get('department')),
          qualifications,
          shiftPeriod,
          availability,
          experienceYears: experience,
        })
      } else {
        const password = String(formData.get('password'))
        if (password.length < 10) {
          setFormError('Set a password with at least 10 characters.')
          return
        }
        await nurseService.create({
          firstName,
          lastName,
          email: String(formData.get('email')).trim(),
          phone: String(formData.get('phone')).trim(),
          department: String(formData.get('department')),
          qualifications,
          shiftPeriod,
          availability,
          experienceYears: experience,
          password,
        })
      }
      const rows = await nurseService.list({ limit: 100 })
      setNurses(rows.map(toNurse))
      setFormOpen(false)
      setEditingNurse(null)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save nurse.')
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] font-sans text-[#263548]">
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-3 border-b border-[#e7edf4] bg-white px-4 shadow-sm sm:px-6">
        <div className="flex shrink-0 items-center gap-2 text-sm font-bold text-[#2364e8]">
          <span className="grid size-8 place-items-center rounded-lg bg-[#2868f0] text-white"><HeartPulse size={17} /></span>
          <span>AstroCare</span>
        </div>
        <label className="ml-auto flex h-9 min-w-0 max-w-[390px] flex-1 items-center gap-2 rounded-lg border border-[#e7edf3] bg-[#f8fafc] px-3 text-[#8997a8]">
          <Search size={14} />
          <span className="sr-only">Search nurses, staff, or records</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search nurses, staff, or records..." className="min-w-0 flex-1 bg-transparent text-[11px] text-[#36465a] outline-none placeholder:text-[#9aa7b6]" />
        </label>
        <div className="hidden items-center gap-2 pl-2 sm:flex">
          <span className="grid size-8 place-items-center rounded-full bg-[#2868f0] text-[10px] font-bold text-white">AD</span>
          <span className="text-right"><strong className="block text-[10px] font-semibold text-[#334155]">Admin</strong><small className="block text-[8px] text-[#8997a8]">Hospital staff</small></span>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-16 z-20 hidden w-[190px] flex-col border-r border-[#e7edf4] bg-white px-3 py-4 sm:flex">
        <p className="mb-2 px-2 text-[8px] font-bold uppercase tracking-[1.2px] text-[#9aa7b6]">Workspace</p>
        <button onClick={onBack} className="mb-1 flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-left text-[10px] font-medium text-[#748297] transition hover:bg-[#f4f7fb] hover:text-[#2868f0]">
          <Home size={15} />Admin overview
        </button>
        <button className="flex h-10 items-center gap-2.5 rounded-lg bg-[#edf4ff] px-2.5 text-left text-[10px] font-semibold text-[#2868f0]" aria-current="page">
          <Users size={15} />Nurse management
        </button>
        <div className="mt-auto border-t border-[#edf1f5] pt-3">
          <button onClick={onBack} className="flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[10px] font-medium text-[#748297] transition hover:bg-[#f4f7fb] hover:text-[#2868f0]">
            <Settings size={15} />Administration
          </button>
        </div>
      </aside>

      <main className="min-h-screen pt-16 sm:ml-[190px]">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-[9px] font-semibold uppercase tracking-[1.25px] text-[#8795a7]">Staff workspace</span>
              <h1 className="mb-0 mt-1 text-[23px] font-bold tracking-tight text-[#233248]">Nurse Management</h1>
              <p className="mb-0 mt-1 text-[11px] text-[#8997a8]">Manage your nursing team, department assignments, and shifts.</p>
              {formError && !formOpen && <p role="alert" className="mb-0 mt-2 text-[9px] text-rose-600">{formError}</p>}
            </div>
            <button onClick={() => openNurseForm()} className="flex h-9 items-center gap-2 rounded-lg bg-[#2868f0] px-3.5 text-[10px] font-semibold text-white shadow-sm shadow-blue-200 transition hover:bg-[#1d56d4]">
              <Plus size={14} />Register nurse
            </button>
          </div>

          <section className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Nurse statistics">
            {[
              { label: 'Total nurses', value: nurses.length, note: 'In the staff directory', icon: Users, tone: 'bg-[#edf4ff] text-[#2868f0]' },
              { label: 'Available now', value: availableCount, note: 'Ready for assignment', icon: UserRoundCheck, tone: 'bg-[#eaf8f0] text-[#1d9a5c]' },
              { label: 'Night shift', value: nightShiftCount, note: 'Scheduled tonight', icon: Clock3, tone: 'bg-[#f1edff] text-[#7857d8]' },
              { label: 'On leave', value: leaveCount, note: 'Currently unavailable', icon: CalendarDays, tone: 'bg-[#fff4e8] text-[#d98a22]' },
            ].map(({ label, value, note, icon: Icon, tone }) => (
              <article key={label} className="rounded-xl border border-[#e7edf4] bg-white p-3.5 shadow-sm sm:p-4">
                <div className="flex items-start justify-between gap-2">
                  <div><p className="mb-0 text-[10px] font-medium text-[#8090a3]">{label}</p><strong className="mt-1 block text-[23px] font-bold leading-tight text-[#263548]">{value}</strong></div>
                  <span className={`grid size-9 place-items-center rounded-lg ${tone}`}><Icon size={17} /></span>
                </div>
                <p className="mb-0 mt-2 text-[9px] text-[#99a5b3]">{note}</p>
              </article>
            ))}
          </section>

          <div className="grid items-start gap-4 xl:grid-cols-12">
            <section className="overflow-hidden rounded-xl border border-[#e7edf4] bg-white shadow-sm xl:col-span-8" aria-labelledby="nurse-directory-title">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1f5] px-4 py-3.5">
                <div>
                  <h2 id="nurse-directory-title" className="mb-0 text-[13px] font-bold text-[#2b3a4e]">Nurse directory</h2>
                  <p className="mb-0 mt-1 text-[9px] text-[#91a0b0]">{filteredNurses.length} nurses shown · Update assignments and availability</p>
                </div>
                <select aria-label="Filter nurses by availability" value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)} className="h-8 rounded-lg border border-[#e4eaf1] bg-white px-2.5 text-[9px] text-[#617186] outline-none focus:border-[#8db1ff]">
                  {['All nurses', 'Available', 'On leave', 'Off duty'].map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] border-collapse text-left">
                  <thead><tr className="bg-[#f8fafc] text-[8px] font-semibold uppercase tracking-wide text-[#93a0af]">
                    <th className="px-4 py-2.5">Nurse</th><th className="px-3 py-2.5">Department</th><th className="px-3 py-2.5">Qualifications</th><th className="px-3 py-2.5">Work shift</th><th className="px-3 py-2.5">Availability</th><th className="px-3 py-2.5 text-right">Actions</th>
                  </tr></thead>
                  <tbody>
                    {filteredNurses.map((nurse) => (
                      <tr key={nurse.id} className="border-t border-[#eff3f7] align-middle hover:bg-[#fbfcfe]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#eaf1ff] text-[9px] font-bold text-[#2868f0]">{nurse.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
                            <span><strong className="block text-[9px] font-semibold text-[#39495d]">{nurse.name}</strong><small className="mt-0.5 block text-[8px] text-[#96a2b0]">{nurse.id}</small></span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <select aria-label={`Department for ${nurse.name}`} value={nurse.department} onChange={(event) => updateNurse(nurse.id, { department: event.target.value })} className="max-w-[120px] rounded-md border border-[#e7edf4] bg-white px-1.5 py-1.5 text-[8px] text-[#596a7e] outline-none focus:border-[#8db1ff]">
                            {nurseDepartments.map((department) => <option key={department}>{department}</option>)}
                          </select>
                        </td>
                        <td className="px-3 py-3"><div className="flex max-w-[130px] flex-wrap gap-1">{nurse.qualifications.map((qualification) => <span key={qualification} className="rounded bg-[#f0f4f9] px-1.5 py-1 text-[7px] font-medium text-[#708096]">{qualification}</span>)}</div></td>
                        <td className="px-3 py-3">
                          <select aria-label={`Shift for ${nurse.name}`} value={nurse.shift} onChange={(event) => updateNurse(nurse.id, { shift: event.target.value as NurseShift })} className="rounded-md border border-[#e7edf4] bg-white px-1.5 py-1.5 text-[8px] text-[#596a7e] outline-none focus:border-[#8db1ff]">
                            {(['Day shift', 'Evening shift', 'Night shift'] as NurseShift[]).map((shift) => <option key={shift}>{shift}</option>)}
                          </select>
                        </td>
                        <td className="px-3 py-3">
                          <select aria-label={`Availability for ${nurse.name}`} value={nurse.availability} onChange={(event) => updateNurse(nurse.id, { availability: event.target.value as NurseAvailability })} className={`rounded-full border-0 px-2 py-1.5 text-[8px] font-semibold outline-none ${nurse.availability === 'Available' ? 'bg-[#e9f8ef] text-[#238b56]' : nurse.availability === 'On leave' ? 'bg-[#fff4e6] text-[#bc7a21]' : 'bg-[#f0f2f5] text-[#788697]'}`}>
                            {(['Available', 'On leave', 'Off duty'] as NurseAvailability[]).map((status) => <option key={status}>{status}</option>)}
                          </select>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex justify-end gap-1">
                            <button onClick={() => setSelectedNurseId(nurse.id)} className="grid size-7 place-items-center rounded-md text-[#71839a] hover:bg-[#edf4ff] hover:text-[#2868f0]" aria-label={`View ${nurse.name} details`} title="View details"><Eye size={13} /></button>
                            <button onClick={() => openNurseForm(nurse)} className="grid size-7 place-items-center rounded-md text-[#71839a] hover:bg-[#edf4ff] hover:text-[#2868f0]" aria-label={`Edit ${nurse.name}`} title="Edit nurse"><MoreHorizontal size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredNurses.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-[10px] text-[#8291a3]">No nurses match your search or filter.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-xl border border-[#e7edf4] bg-white p-4 shadow-sm xl:col-span-4" aria-labelledby="department-assignments-title">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div><h2 id="department-assignments-title" className="mb-0 text-[13px] font-bold text-[#2b3a4e]">Department assignments</h2><p className="mb-0 mt-1 text-[9px] text-[#91a0b0]">Current nursing coverage by department</p></div>
                <Building2 size={16} className="text-[#8295af]" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {nurseDepartments.map((department) => {
                  const assignedNurses = nurses.filter((nurse) => nurse.department === department)
                  return (
                    <article key={department} className={`min-h-[82px] rounded-lg border p-2.5 ${assignedNurses.length ? 'border-[#d7e9df] bg-[#f6fbf8]' : 'border-dashed border-[#dfe6ee] bg-[#fbfcfd]'}`}>
                      <div className="flex items-start justify-between gap-1">
                        <strong className="text-[9px] font-semibold text-[#485a6f]">{department}</strong>
                        <span className={`rounded-full px-1.5 py-0.5 text-[7px] font-semibold ${assignedNurses.length ? 'bg-[#e5f5ec] text-[#258856]' : 'bg-[#f0f3f6] text-[#8492a2]'}`}>{assignedNurses.length} assigned</span>
                      </div>
                      {assignedNurses.length > 0
                        ? <p className="mb-0 mt-2 line-clamp-2 text-[8px] leading-relaxed text-[#7b8b9d]">{assignedNurses.map((nurse) => nurse.name).join(', ')}</p>
                        : <p className="mb-0 mt-2 text-[8px] text-[#9aa6b4]">No nurses assigned</p>}
                    </article>
                  )
                })}
              </div>
              <p className="mb-0 mt-3 flex items-center gap-1.5 text-[8px] text-[#8b98a8]"><Building2 size={11} />Change a nurse&apos;s department from the directory.</p>
            </section>
          </div>
        </div>
      </main>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15243a]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}>
          <form onSubmit={saveNurse} className="w-full max-w-lg rounded-2xl border border-[#e5ebf2] bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-start justify-between">
              <div><h2 className="mb-0 text-base font-bold text-[#29394e]">{editingNurse ? 'Update nurse details' : 'Register new nurse'}</h2><p className="mb-0 mt-1 text-[9px] text-[#8b99a9]">Add staff details, qualifications, and work assignment.</p></div>
              <button type="button" onClick={() => setFormOpen(false)} aria-label="Close nurse form" className="grid size-8 place-items-center rounded-lg text-[#7b8998] hover:bg-[#f2f5f8]"><X size={16} /></button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Full name<input required name="name" defaultValue={editingNurse?.name ?? ''} className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="Nurse name" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Email address<input required type="email" name="email" defaultValue={editingNurse?.email ?? ''} className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="name@hospital.example" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Phone number<input required name="phone" defaultValue={editingNurse?.phone ?? ''} className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="+1 (555) 000-0000" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Qualifications<input required name="qualifications" defaultValue={editingNurse?.qualifications.join(', ') ?? ''} className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="RN, BLS" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Department<select name="department" defaultValue={editingNurse?.department ?? nurseDepartments[0]} className="h-9 rounded-lg border border-[#e2e8ef] bg-white px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]">{nurseDepartments.map((department) => <option key={department}>{department}</option>)}</select></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Work shift<select name="shift" defaultValue={editingNurse?.shift ?? 'Day shift'} className="h-9 rounded-lg border border-[#e2e8ef] bg-white px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]">{(['Day shift', 'Evening shift', 'Night shift'] as NurseShift[]).map((shift) => <option key={shift}>{shift}</option>)}</select></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Availability<select name="availability" defaultValue={editingNurse?.availability ?? 'Available'} className="h-9 rounded-lg border border-[#e2e8ef] bg-white px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]">{(['Available', 'On leave', 'Off duty'] as NurseAvailability[]).map((status) => <option key={status}>{status}</option>)}</select></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Experience<input name="experience" defaultValue={editingNurse?.experience.replace(' years', '') ?? ''} type="number" min="0" className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="Years" /></label>
              {!editingNurse && <label className="grid gap-1 text-[9px] font-medium text-[#64758a] sm:col-span-2">Initial password<input name="password" type="password" required minLength={10} autoComplete="new-password" className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="At least 10 characters" /></label>}
            </div>
            {formError && <p role="alert" className="mb-0 mt-3 text-[9px] font-medium text-rose-600">{formError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-[#e2e8ef] px-3.5 py-2 text-[9px] font-medium text-[#68798d] hover:bg-[#f8fafc]">Cancel</button>
              <button type="submit" className="flex items-center gap-1.5 rounded-lg bg-[#2868f0] px-3.5 py-2 text-[9px] font-semibold text-white hover:bg-[#1d56d4]"><Plus size={12} />{editingNurse ? 'Save changes' : 'Register nurse'}</button>
            </div>
          </form>
        </div>
      )}

      {selectedNurse && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#15243a]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSelectedNurseId('') }}>
          <section role="dialog" aria-modal="true" aria-labelledby="nurse-details-title" className="w-full max-w-md rounded-2xl border border-[#e5ebf2] bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-full bg-[#eaf1ff] text-[11px] font-bold text-[#2868f0]">{selectedNurse.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
                <div><h2 id="nurse-details-title" className="mb-0 text-sm font-bold text-[#2b3a4e]">{selectedNurse.name}</h2><p className="mb-0 mt-1 text-[9px] text-[#8c99a9]">{selectedNurse.id} · {selectedNurse.experience} experience</p></div>
              </div>
              <button onClick={() => setSelectedNurseId('')} aria-label="Close nurse details" className="grid size-8 place-items-center rounded-lg text-[#7b8998] hover:bg-[#f2f5f8]"><X size={16} /></button>
            </div>
            <div className="mt-5 space-y-3 border-t border-[#edf1f5] pt-4 text-[10px]">
              <p className="flex items-center gap-2 text-[#65768b]"><Mail size={13} className="text-[#8b9bb0]" />{selectedNurse.email}</p>
              <p className="flex items-center gap-2 text-[#65768b]"><Phone size={13} className="text-[#8b9bb0]" />{selectedNurse.phone}</p>
              <p className="flex items-center gap-2 text-[#65768b]"><Building2 size={13} className="text-[#8b9bb0]" />{selectedNurse.department}</p>
              <p className="flex items-center gap-2 text-[#65768b]"><Clock3 size={13} className="text-[#8b9bb0]" />{selectedNurse.shift} · {selectedNurse.availability}</p>
              <div><span className="mb-1.5 block text-[8px] font-semibold uppercase tracking-wide text-[#94a1b0]">Qualifications</span><div className="flex flex-wrap gap-1.5">{selectedNurse.qualifications.map((qualification) => <span key={qualification} className="rounded-md bg-[#f0f4f9] px-2 py-1 text-[8px] font-medium text-[#62748a]">{qualification}</span>)}</div></div>
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => { openNurseForm(selectedNurse); setSelectedNurseId('') }} className="rounded-lg bg-[#2868f0] px-3.5 py-2 text-[9px] font-semibold text-white hover:bg-[#1d56d4]">Edit nurse</button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

function AdminDashboard({
  onLogout,
  theme = 'dark',
  onToggleTheme,
}: {
  onLogout?: () => void
  theme?: 'dark' | 'light'
  onToggleTheme?: () => void
} = {}) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeSection, setActiveSection] = useState('Overview')
  const [activeTopLink, setActiveTopLink] = useState('Admin')
  const [activeModule, setActiveModule] = useState('')
  const [search, setSearch] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [summaryError, setSummaryError] = useState('')

  useEffect(() => {
    if (isLocalDemoMode) return
    dashboardService.summary()
      .then(setSummary)
      .catch((loadError: unknown) => setSummaryError(loadError instanceof Error ? loadError.message : 'Could not load dashboard statistics.'))
  }, [])

  if (activeTopLink === 'Reception') {
    return (
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#f5f7fb] text-sm text-slate-500">Loading receptionist workspace...</div>}>
        <ReceptionistDashboard
          onBack={() => setActiveTopLink('Admin')}
          onPatients={() => setActiveTopLink('Patients')}
          onAppointments={() => setActiveTopLink('Appointments')}
        />
      </Suspense>
    )
  }
  if (activeTopLink === 'Patients') {
    return (
      <PatientManagement
        onBack={() => setActiveTopLink('Admin')}
        onPharmacy={() => setActiveTopLink('Pharmacy')}
        onLaboratory={() => setActiveTopLink('Lab')}
        onAppointments={() => setActiveTopLink('Appointments')}
        onMedicalRecords={() => setActiveTopLink('Records')}
        onBilling={() => setActiveTopLink('Billing')}
        onReports={() => setActiveTopLink('Reports')}
      />
    )
  }
  if (activeTopLink === 'Appointments') {
    return (
      <AppointmentManagement
        onBack={() => setActiveTopLink('Admin')}
        onPatients={() => setActiveTopLink('Patients')}
        onPharmacy={() => setActiveTopLink('Pharmacy')}
        onLaboratory={() => setActiveTopLink('Lab')}
        onMedicalRecords={() => setActiveTopLink('Records')}
        onBilling={() => setActiveTopLink('Billing')}
        onReports={() => setActiveTopLink('Reports')}
      />
    )
  }
  if (activeTopLink === 'Records') {
    return (
      <MedicalRecordsDashboard
        onBack={() => setActiveTopLink('Admin')}
        onPatients={() => setActiveTopLink('Patients')}
        onAppointments={() => setActiveTopLink('Appointments')}
        onPharmacy={() => setActiveTopLink('Pharmacy')}
        onLaboratory={() => setActiveTopLink('Lab')}
        onBilling={() => setActiveTopLink('Billing')}
        onReports={() => setActiveTopLink('Reports')}
      />
    )
  }
  if (activeTopLink === 'Billing') {
    return (
      <BillingDashboard
        onBack={() => setActiveTopLink('Admin')}
        onPatients={() => setActiveTopLink('Patients')}
        onAppointments={() => setActiveTopLink('Appointments')}
        onPharmacy={() => setActiveTopLink('Pharmacy')}
        onLaboratory={() => setActiveTopLink('Lab')}
        onMedicalRecords={() => setActiveTopLink('Records')}
        onReports={() => setActiveTopLink('Reports')}
      />
    )
  }
  if (activeTopLink === 'Reports') {
    return (
      <ReportsDashboard
        onBack={() => setActiveTopLink('Admin')}
        onPatients={() => setActiveTopLink('Patients')}
        onAppointments={() => setActiveTopLink('Appointments')}
        onBilling={() => setActiveTopLink('Billing')}
        onMedicalRecords={() => setActiveTopLink('Records')}
        onLaboratory={() => setActiveTopLink('Lab')}
        onPharmacy={() => setActiveTopLink('Pharmacy')}
        onStaff={() => {
          setActiveTopLink('Admin')
          setActiveSection('Staff')
        }}
      />
    )
  }
  if (activeTopLink === 'Doctors') {
    return (
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#f5f7fb] text-sm text-slate-500">Loading doctor management...</div>}>
        <DoctorDashboard
          onBack={() => setActiveTopLink('Admin')}
          onNurses={() => {
            setActiveTopLink('Admin')
            setActiveSection('Staff')
          }}
        />
      </Suspense>
    )
  }
  if (activeTopLink === 'Doctor Dashboard') {
    return (
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#f5f7fb] text-sm text-slate-500">Loading doctor dashboard...</div>}>
        <DoctorClinicalDashboard onBack={() => setActiveTopLink('Admin')} />
      </Suspense>
    )
  }
  if (activeTopLink === 'Pharmacy') {
    return (
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#f5f7fb] text-sm text-slate-500">Loading pharmacy workspace...</div>}>
        <PharmacyDashboard onBack={() => setActiveTopLink('Admin')} onBilling={() => setActiveTopLink('Billing')} onReports={() => setActiveTopLink('Reports')} />
      </Suspense>
    )
  }
  if (activeTopLink === 'Lab') {
    return (
      <LaboratoryDashboard
        onBack={() => setActiveTopLink('Admin')}
        onPharmacy={() => setActiveTopLink('Pharmacy')}
        onPatients={() => setActiveTopLink('Patients')}
        onAppointments={() => setActiveTopLink('Appointments')}
        onMedicalRecords={() => setActiveTopLink('Records')}
        onBilling={() => setActiveTopLink('Billing')}
        onReports={() => setActiveTopLink('Reports')}
      />
    )
  }
  if (activeSection === 'Users') {
    return <AdminUsers onBack={() => { setActiveSection('Overview'); setActiveModule(''); setActiveTopLink('Admin') }} />
  }
  if (activeSection === 'Departments') {
    return <AdminDepartments onBack={() => { setActiveSection('Overview'); setActiveModule(''); setActiveTopLink('Admin') }} />
  }
  if (activeSection === 'System Settings') {
    return <AdminSystemSettings onBack={() => { setActiveSection('Overview'); setActiveModule(''); setActiveTopLink('Admin') }} />
  }
  if (activeSection === 'Staff') {
    return (
      <NurseManagement onBack={() => {
        setActiveSection('Overview')
        setActiveModule('')
        setActiveTopLink('Admin')
      }} />
    )
  }

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

  const statCards = [
    { label: 'Total Patients', value: summary?.patients, icon: UserRound, color: 'text-indigo-300', iconBg: 'bg-indigo-700/70' },
    { label: "Today's Appointments", value: summary?.appointmentsToday, icon: CalendarCheck, color: 'text-purple-300', iconBg: 'bg-purple-800/80' },
    { label: 'Pending Lab Orders', value: summary?.pendingLabOrders, icon: FlaskConical, color: 'text-emerald-400', iconBg: 'bg-emerald-800/80' },
    { label: 'Pending Prescriptions', value: summary?.pendingPrescriptions, icon: Pill, color: 'text-rose-400', iconBg: 'bg-red-900/90' },
  ]

  return (
    <div className="admin-theme-surface min-h-screen min-w-[360px] bg-[#070b14] font-sans text-slate-200">
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-3 border-b border-[#202737] bg-[#080c15]/95 px-3 backdrop-blur-xl sm:gap-4 sm:px-5 lg:px-[30px]">
        <a className="flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight text-violet-400 no-underline sm:w-36 sm:text-xl" href="#" aria-label="AstroCare home">
          <span className="grid size-6 place-items-center rounded-full bg-gradient-to-br from-violet-400 to-indigo-700 text-white shadow-lg shadow-violet-500/20">
            <ShieldPlus size={17} strokeWidth={2.8} />
          </span>
          <span>AstroCare</span>
        </a>
        <nav className="hidden h-10 items-center rounded-xl border border-[#222b3a] bg-[#141a27] p-1 md:flex" aria-label="Main navigation">
          {[
            { label: 'Patients', icon: Users, color: 'text-violet-400' },
            { label: 'Reception', icon: UserRoundPlus, color: 'text-sky-400' },
            { label: 'Appointments', icon: CalendarCheck, color: 'text-emerald-400' },
            { label: 'Lab', icon: FlaskConical, color: 'text-blue-400' },
            { label: 'Pharmacy', icon: Pill, color: 'text-purple-400' },
            { label: 'Billing', icon: CreditCard, color: 'text-cyan-400' },
            { label: 'Reports', icon: ChartNoAxesCombined, color: 'text-amber-400' },
            { label: 'Admin', icon: Settings, color: 'text-rose-400' },
          ].map(({ label, icon: Icon, color }) => (
            <button
              className={`flex h-[30px] items-center justify-center gap-2 rounded-lg px-2 text-[11px] font-medium transition sm:px-3 ${activeTopLink === label ? 'bg-[#202838] text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
              key={label}
              onClick={() => setActiveTopLink(label)}
            >
              <Icon size={15} className={color} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <label className="ml-auto flex h-9 min-w-0 max-w-[250px] flex-1 items-center gap-2 rounded-full border border-[#222b3a] bg-[#151c2a] px-3 text-slate-400 transition focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20 sm:ml-auto sm:flex-none sm:w-[min(250px,22vw)] sm:px-4">
          <span className="sr-only">Search patients and reports</span>
          <input
            type="search"
            className="min-w-0 flex-1 border-0 bg-transparent text-[10px] text-slate-100 outline-none placeholder:text-slate-500 sm:text-xs"
            placeholder="Search patients, reports..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Search size={17} />
        </label>
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <div className="relative">
            <button
              className={`relative grid size-8 place-items-center rounded-lg text-slate-300 transition hover:bg-white/5 ${notificationsOpen ? 'bg-white/5 text-white' : ''}`}
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen(!notificationsOpen)}
            >
              <Bell size={17} />
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full border border-[#080c15] bg-rose-400" />
            </button>
            {notificationsOpen && (
              <div className="absolute right-0 top-11 w-60 rounded-xl border border-[#2b3547] bg-[#171f2d] p-4 shadow-2xl shadow-black/40">
                <strong className="text-sm">Notifications</strong>
                <p className="mb-0 mt-2 text-xs leading-relaxed text-slate-400">All caught up. New updates will appear here.</p>
              </div>
            )}
          </div>
          <button
            type="button"
            className="grid size-8 place-items-center rounded-lg text-amber-300 transition hover:bg-white/5"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={theme === 'light'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            className="flex items-center gap-2 text-xs font-medium text-slate-200"
            aria-label="Sign out administrator"
            onClick={onLogout}
          >
            <span className="grid size-8 place-items-center rounded-full border border-rose-300/30 bg-gradient-to-br from-rose-950 to-slate-900 text-rose-400 shadow-[0_0_0_2px_#121a24]">
              <HeartPulse size={18} />
            </span>
            <span className="hidden sm:inline">admin</span>
            <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
          </button>
        </div>
      </header>

      <aside className={`fixed bottom-0 left-0 top-16 z-20 flex flex-col items-center border-r border-[#202737] bg-[#0b101a] px-2 py-3 transition-all duration-200 ${sidebarOpen ? 'w-[72px]' : 'w-[56px]'}`}>
        <button
          className="mb-3 grid h-9 w-full place-items-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {sidebarOpen ? <ChevronsRight size={20} /> : <Menu size={19} />}
        </button>
        <nav className="flex w-full flex-col gap-1.5" aria-label="Dashboard sections">
          {sidebarItems.map(({ label, icon: Icon, color }) => (
            <button
              key={label}
              className={`group flex h-10 w-full items-center gap-3 overflow-hidden rounded-lg px-3 transition ${activeSection === label ? 'bg-[#293d9e] text-white shadow-lg shadow-blue-950/30' : 'text-slate-500 hover:bg-[#171f2d] hover:text-white'} ${sidebarOpen ? '' : 'justify-center px-0'}`}
              title={label}
              aria-label={label}
              onClick={() => {
                setActiveSection(label)
                if (label === 'Patients') setActiveTopLink('Patients')
                if (label === 'Doctor Dashboard') setActiveTopLink('Doctor Dashboard')
                if (label === 'Doctors') setActiveTopLink('Doctors')
                if (label === 'Reception') setActiveTopLink('Reception')
                if (label === 'Appointments') setActiveTopLink('Appointments')
                if (label === 'Records') setActiveTopLink('Records')
                if (label === 'Billing') setActiveTopLink('Billing')
                if (label === 'Reports') setActiveTopLink('Reports')
                if (label === 'Pharmacy') setActiveTopLink('Pharmacy')
                if (label === 'Laboratory') setActiveTopLink('Lab')
                if (label === 'Overview') {
                  setActiveTopLink('Admin')
                  setActiveModule('')
                }
                if (label === 'Users' || label === 'Departments' || label === 'System Settings') setActiveTopLink('Admin')
                if (label === 'Staff') setActiveTopLink('Admin')
              }}
            >
              <Icon size={18} strokeWidth={2.3} className={`shrink-0 ${activeSection === label ? 'text-white' : color}`} />
              {sidebarOpen && <span className="truncate text-xs text-slate-300">{label}</span>}
            </button>
          ))}
        </nav>
        <div className="mt-auto flex w-full flex-col gap-1.5 border-t border-[#212938] pt-3">
          <button className={`flex h-10 w-full items-center gap-3 overflow-hidden rounded-lg px-3 text-violet-300 transition hover:bg-[#171f2d] ${sidebarOpen ? '' : 'justify-center px-0'}`} title="Facilities" aria-label="Facilities">
            <Home size={18} className="shrink-0" />
            {sidebarOpen && <><span className="truncate text-xs text-slate-300">Facilities</span><span className="ml-auto rounded-full bg-indigo-950 px-2 py-1 text-[9px] text-indigo-200">3 Low</span></>}
          </button>
          <button className={`flex h-10 w-full items-center gap-3 overflow-hidden rounded-lg px-3 text-emerald-400 transition hover:bg-[#171f2d] ${sidebarOpen ? '' : 'justify-center px-0'}`} title="Analytics" aria-label="Analytics">
            <Activity size={18} className="shrink-0" />
            {sidebarOpen && <><span className="truncate text-xs text-slate-300">Analytics</span><span className="ml-auto rounded-full bg-emerald-950 px-2 py-1 text-[9px] text-emerald-300">New</span></>}
          </button>
        </div>
      </aside>

      <main className={`min-h-screen pb-5 pt-20 transition-[margin] duration-200 ${sidebarOpen ? 'ml-[72px]' : 'ml-[56px]'}`}>
        <div className="px-3 sm:px-5 lg:px-7">
          <div className="mb-5 flex flex-col justify-between gap-4 lg:min-h-[74px] lg:flex-row lg:items-end">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[9px] font-bold tracking-[1.35px] text-slate-500">
                <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#22d89988]" />
                HOSPITAL MANAGEMENT
              </div>
              <h1 className="m-0 text-[22px] font-bold tracking-tight text-slate-100 sm:text-[27px]">Hospital Admin Dashboard</h1>
              <p className="mb-0 mt-1.5 text-xs text-slate-300 sm:text-[13px]">
                Welcome back, <strong className="font-semibold text-blue-400">Dr. Administrator.</strong> Here&apos;s your hospital overview.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 lg:justify-end">
              <span className="flex h-9 items-center gap-2 rounded-lg border border-[#2b3544] bg-[#18212e] px-3 text-[11px] text-slate-200">
                <CalendarDays size={15} className="text-blue-400" />{dateLabel}
              </span>
              <span className="flex items-center gap-2 whitespace-nowrap text-[10px] text-slate-500">
                <span className="size-1.5 rounded-full bg-emerald-400" />Updated just now
              </span>
            </div>
          </div>

          {summaryError && <p className="mb-3 rounded-lg border border-rose-900 bg-rose-950/40 p-3 text-xs text-rose-300" role="alert">{summaryError}</p>}
          <section className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-5" aria-label="Hospital statistics">
            {statCards.map(({ label, value, icon: Icon, color, iconBg }) => (
              <article className="relative flex min-h-[145px] justify-between overflow-hidden rounded-xl border border-[#273143] bg-gradient-to-br from-[#1d2736] to-[#1b2432] p-3.5 shadow-lg shadow-black/10 sm:min-h-[165px] sm:p-5" key={label}>
                <div className="relative z-10 flex min-w-0 flex-col">
                  <span className="text-[10px] font-medium leading-snug text-slate-400 sm:text-xs">{label}</span>
                  <strong className={`mt-2 text-2xl font-bold leading-none tracking-tight sm:text-[27px] ${color}`}>{value?.toLocaleString() ?? '—'}</strong>
                  <span className="mt-4 text-[9px] text-slate-400 sm:mt-5 sm:text-[11px]">
                    {isLocalDemoMode ? 'Demo data' : 'Live database value'}
                  </span>
                </div>
                <span className={`grid size-10 shrink-0 place-items-center rounded-lg text-white/90 sm:size-[50px] ${iconBg}`}>
                  <Icon size={22} />
                </span>
                <svg className="absolute inset-x-0 bottom-0 h-8 w-full opacity-15" viewBox="0 0 100 25" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 21 C15 18 14 13 27 16 S43 10 54 13 S68 3 79 9 S90 5 100 2" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              </article>
            ))}
            <article className="relative col-span-2 min-h-[126px] overflow-hidden rounded-xl border border-[#273143] border-l-[3px] border-l-purple-500 bg-gradient-to-br from-[#1d2736] to-[#1b2432] p-4 shadow-lg shadow-black/10 lg:col-span-1 lg:min-h-[165px] lg:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">Unpaid Invoices</span>
                <span className="grid size-9 place-items-center rounded-lg bg-purple-900/80 text-purple-200"><DollarSign size={21} /></span>
              </div>
              <div className="mt-3 flex items-baseline gap-2 lg:mt-5">
                <strong className="text-[22px] font-bold tracking-tight text-slate-100">{summary?.unpaidInvoices.toLocaleString() ?? '—'}</strong>
              </div>
              <span className="mt-1 block text-[10px] text-slate-400">Low stock medicines: {summary?.lowStockMedicines.toLocaleString() ?? '—'}</span>
              <div className="absolute inset-x-4 bottom-4 h-[3px] rounded-full bg-purple-950"><span className="block h-full w-[72%] rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-400" /></div>
            </article>
          </section>

          <section className="mb-5" aria-labelledby="admin-modules-title">
            <div className="mb-3 flex items-end justify-between gap-3 px-0.5">
              <div>
                <span className="text-[8px] font-bold tracking-[1.15px] text-slate-500">WORKSPACE</span>
                <h2 id="admin-modules-title" className="mb-0 mt-1 text-[15px] font-semibold text-slate-200">Administration</h2>
              </div>
              <span className="text-right text-[10px] text-slate-500">Manage your hospital operations</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {adminModules.map(({ label, description, icon: Icon, color }) => (
                <button
                  className={`flex min-h-[66px] min-w-0 items-center gap-2 rounded-xl border p-2.5 text-left transition hover:-translate-y-px hover:border-violet-500/50 hover:bg-[#1d2436] sm:gap-2.5 sm:p-3 ${activeModule === label ? 'border-violet-500/70 bg-[#1d2436]' : 'border-[#273143] bg-gradient-to-br from-[#171f2d] to-[#141c28]'}`}
                  key={label}
                  onClick={() => {
                    setActiveModule(label)
                    setActiveSection(label === 'System settings' ? 'System Settings' : label)
                    if (label === 'Reports') setActiveTopLink('Reports')
                    if (label === 'Doctors') setActiveTopLink('Doctors')
                    if (label === 'Staff') setActiveTopLink('Admin')
                    if (label === 'Users' || label === 'Departments' || label === 'System settings') setActiveTopLink('Admin')
                  }}
                  aria-pressed={activeModule === label}
                >
                  <span className={`grid size-8 shrink-0 place-items-center rounded-lg sm:size-[35px] ${color}`}><Icon size={18} /></span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <strong className="truncate text-[9px] font-semibold text-slate-200 sm:text-[10px]">{label}</strong>
                    <small className="line-clamp-2 text-[7px] leading-snug text-slate-500 sm:text-[8px]">{description}</small>
                  </span>
                  <ChevronDown size={14} className="shrink-0 -rotate-90 text-slate-500" />
                </button>
              ))}
            </div>
            {activeModule && (
              <p className="mb-0 mt-2 flex items-center gap-2 text-[10px] text-slate-400" role="status">
                <span className="size-1.5 rounded-full bg-emerald-400" />{activeModule} selected. Use the navigation to manage this area.
              </p>
            )}
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <AdmissionsChart />
            <AppointmentChart />
          </div>

          <section className="mt-4 flex min-h-[64px] flex-wrap items-center gap-2.5 rounded-xl border border-[#252f40] bg-[#111925] px-3 py-2.5 sm:gap-3.5 sm:px-4" aria-label="Hospital status">
            <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-950 text-emerald-300"><Activity size={17} /></div>
            <div className="flex flex-col gap-0.5">
              <strong className="text-[11px] font-semibold text-slate-200">Hospital status</strong>
              <span className="text-[10px] text-slate-500">Everything is running smoothly</span>
            </div>
            <span className="hidden h-7 w-px bg-[#293342] sm:block" />
            <span className="flex items-center gap-2 text-[9px] text-slate-400 sm:text-[10px]"><span className="size-1.5 rounded-full bg-emerald-400" />All systems operational</span>
            <button onClick={() => setActiveTopLink('Reports')} className="ml-auto flex items-center gap-1 rounded-md bg-indigo-950/70 px-2 py-1.5 text-[9px] text-indigo-300 transition hover:bg-indigo-900/70 sm:text-[10px]">
              View reports <ChevronDown size={13} className="-rotate-90" />
            </button>
          </section>
          <footer className="pt-3 text-center text-[9px] text-slate-600">AstroCare Hospital Management <span className="mx-1 text-slate-400">•</span> Secure admin portal</footer>
        </div>
      </main>
    </div>
  )
}

export default AdminDashboard
