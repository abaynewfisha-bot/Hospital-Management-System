import { useEffect, useState, type FormEvent } from 'react'
import { doctorService } from '../../services/doctorService'
import type { Doctor as ApiDoctor } from '../../models/doctor'
import { isLocalDemoMode } from '../../services/api'
import {
  Activity,
  Bell,
  Building2,
  ChevronDown,
  Clock3,
  Eye,
  Home,
  Mail,
  Menu,
  Pencil,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldPlus,
  Stethoscope,
  Trash2,
  UserRound,
  Users,
  X,
} from 'lucide-react'

type DoctorStatus = 'Available' | 'Unavailable'
type Doctor = {
  id: string
  recordId?: number
  name: string
  email: string
  phone: string
  gender: string
  specialization: string
  department: string
  qualification: string
  licenseNumber: string
  experience: number
  status: DoctorStatus
}

const departments = ['Cardiology', 'Emergency', 'Neurology', 'Orthopedics', 'Pediatrics', 'Surgery']
const specializations = ['Cardiology', 'Emergency Medicine', 'Neurology', 'Orthopedics', 'Pediatrics', 'General Surgery']
const initialDoctors: Doctor[] = [
  { id: 'DR-1048', name: 'Dr. Olivia Bennett', email: 'olivia.bennett@astrocare.example', phone: '+1 (555) 018-1048', gender: 'Female', specialization: 'Cardiology', department: 'Cardiology', qualification: 'MD, FACC', licenseNumber: 'LIC-CA-82041', experience: 12, status: 'Available' },
  { id: 'DR-1047', name: 'Dr. Ethan Carter', email: 'ethan.carter@astrocare.example', phone: '+1 (555) 018-1047', gender: 'Male', specialization: 'General Surgery', department: 'Surgery', qualification: 'MD, FACS', licenseNumber: 'LIC-CA-73108', experience: 9, status: 'Available' },
  { id: 'DR-1046', name: 'Dr. Sophia Martinez', email: 'sophia.martinez@astrocare.example', phone: '+1 (555) 018-1046', gender: 'Female', specialization: 'Pediatrics', department: 'Pediatrics', qualification: 'MD, FAAP', licenseNumber: 'LIC-CA-61027', experience: 7, status: 'Unavailable' },
  { id: 'DR-1045', name: 'Dr. Noah Williams', email: 'noah.williams@astrocare.example', phone: '+1 (555) 018-1045', gender: 'Male', specialization: 'Neurology', department: 'Neurology', qualification: 'MD, PhD', licenseNumber: 'LIC-CA-58814', experience: 15, status: 'Available' },
  { id: 'DR-1044', name: 'Dr. Ava Thompson', email: 'ava.thompson@astrocare.example', phone: '+1 (555) 018-1044', gender: 'Female', specialization: 'Emergency Medicine', department: 'Emergency', qualification: 'MD, FACEP', licenseNumber: 'LIC-CA-49203', experience: 6, status: 'Available' },
]

const weeklyAppointments = [
  { day: 'Mon', height: 'h-[48%]' },
  { day: 'Tue', height: 'h-[72%]' },
  { day: 'Wed', height: 'h-[61%]' },
  { day: 'Thu', height: 'h-[88%]' },
  { day: 'Fri', height: 'h-[68%]' },
  { day: 'Sat', height: 'h-[42%]' },
  { day: 'Sun', height: 'h-[30%]' },
]
const departmentBarWidths = ['w-0', 'w-1/4', 'w-2/4', 'w-3/4', 'w-full']

function toDoctor(row: ApiDoctor): Doctor {
  return {
    id: row.doctorCode,
    recordId: row.id,
    name: `Dr. ${row.firstName} ${row.lastName}`,
    email: row.email,
    phone: row.phone ?? '',
    gender: row.gender.replaceAll('_', ' '),
    specialization: row.specialization,
    department: row.departmentName,
    qualification: row.qualification,
    licenseNumber: row.licenseNumber,
    experience: row.experienceYears,
    status: row.availability === 'available' ? 'Available' : 'Unavailable',
  }
}

function DoctorDashboard({ onBack, onNurses }: { onBack: () => void; onNurses: () => void }) {
  const [doctors, setDoctors] = useState(isLocalDemoMode ? initialDoctors : [])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All status')
  const [formOpen, setFormOpen] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null)
  const [selectedDoctorId, setSelectedDoctorId] = useState('')
  const [deletingDoctor, setDeletingDoctor] = useState<Doctor | null>(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [formError, setFormError] = useState('')
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    doctorService.list()
      .then((rows) => {
        setDoctors(rows.map(toDoctor))
        setApiError('')
      })
      .catch((error: unknown) => setApiError(error instanceof Error ? error.message : 'Could not load doctor records.'))
  }, [])

  async function loadDoctors() {
    try {
      const rows = await doctorService.list()
      setDoctors(rows.map(toDoctor))
      setApiError('')
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not load doctor records.')
      throw error
    }
  }

  const filteredDoctors = doctors.filter((doctor) => {
    const text = `${doctor.id} ${doctor.name} ${doctor.specialization} ${doctor.department} ${doctor.phone}`.toLowerCase()
    return text.includes(search.toLowerCase()) && (statusFilter === 'All status' || doctor.status === statusFilter)
  })
  const selectedDoctor = doctors.find((doctor) => doctor.id === selectedDoctorId)
  const availableCount = doctors.filter((doctor) => doctor.status === 'Available').length
  const departmentStats = departments.map((department) => ({
    department,
    count: doctors.filter((doctor) => doctor.department === department).length,
  }))
  const maxDepartmentCount = Math.max(1, ...departmentStats.map(({ count }) => count))

  function openForm(doctor?: Doctor) {
    setEditingDoctor(doctor ?? null)
    setFormError('')
    setFormOpen(true)
  }

  async function saveDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name')).trim()
    const qualification = String(formData.get('qualification')).trim()
    const password = String(formData.get('password'))
    const experience = Number(formData.get('experience'))

    if (!name || !qualification) {
      setFormError('Enter the doctor’s name and qualification.')
      return
    }
    if ((!editingDoctor || password) && password.length < 10) {
      setFormError('Set a password with at least 10 characters.')
      return
    }
    if (!Number.isFinite(experience) || experience < 0) {
      setFormError('Experience must be a non-negative number.')
      return
    }

    const [firstName, ...lastParts] = name.replace(/^Dr\.?\s*/i, '').split(/\s+/)
    const lastName = lastParts.join(' ') || firstName
    const department = String(formData.get('department'))
    const availability = String(formData.get('status')) === 'Available' ? 'available' : 'unavailable'
    setFormError('')
    try {
      if (editingDoctor?.recordId) {
        await doctorService.update(editingDoctor.recordId, {
          firstName,
          lastName,
          email: String(formData.get('email')).trim(),
          phone: String(formData.get('phone')).trim(),
          gender: String(formData.get('gender')).toLowerCase().replaceAll(' ', '_'),
          specialization: String(formData.get('specialization')),
          department,
          qualification,
          licenseNumber: String(formData.get('licenseNumber')).trim(),
          experienceYears: experience,
          availability,
        })
      } else {
        await doctorService.create({
          firstName,
          lastName,
          email: String(formData.get('email')).trim(),
          phone: String(formData.get('phone')).trim(),
          gender: String(formData.get('gender')).toLowerCase().replaceAll(' ', '_'),
          specialization: String(formData.get('specialization')),
          department,
          qualification,
          licenseNumber: String(formData.get('licenseNumber')).trim(),
          experienceYears: experience,
          availability,
          password,
        })
      }
      await loadDoctors()
      setFormOpen(false)
      setEditingDoctor(null)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save doctor.')
    }
  }

  async function removeDoctor() {
    if (!deletingDoctor?.recordId) return
    try {
      await doctorService.deactivate(deletingDoctor.recordId)
      await loadDoctors()
      setDeletingDoctor(null)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not remove doctor.')
    }
  }

  return (
    <div className="min-h-screen min-w-[360px] bg-[#f4f7fb] font-sans text-[#263548]">
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-3 border-b border-[#e7edf4] bg-white px-3 shadow-sm sm:px-5">
        <button onClick={() => setSidebarOpen((open) => !open)} className="grid size-8 shrink-0 place-items-center rounded-lg text-[#63748a] hover:bg-[#f1f5f9] sm:hidden" aria-label="Toggle sidebar"><Menu size={18} /></button>
        <a href="#" onClick={(event) => { event.preventDefault(); onBack() }} className="flex shrink-0 items-center gap-2 text-sm font-bold text-[#2868f0] no-underline">
          <span className="grid size-8 place-items-center rounded-lg bg-[#2868f0] text-white"><ShieldPlus size={17} /></span>
          <span className="hidden xs:inline">AstroCare</span>
        </a>
        <label className="ml-auto flex h-9 min-w-0 max-w-[410px] flex-1 items-center gap-2 rounded-lg border border-[#e7edf3] bg-[#f8fafc] px-3 text-[#8997a8] sm:ml-4">
          <Search size={14} />
          <span className="sr-only">Search doctors</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search doctors, specialties..." className="min-w-0 flex-1 bg-transparent text-[10px] text-[#36465a] outline-none placeholder:text-[#9aa7b6] sm:text-[11px]" />
        </label>
        <div className="relative">
          <button onClick={() => { setNotificationsOpen((open) => !open); setProfileOpen(false) }} className="relative grid size-9 place-items-center rounded-lg text-[#728197] hover:bg-[#f1f5f9]" aria-label="Notifications">
            <Bell size={16} /><span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#ef5965]" />
          </button>
          {notificationsOpen && <div className="absolute right-0 top-11 z-40 w-56 rounded-xl border border-[#e5ebf2] bg-white p-3 shadow-xl"><strong className="text-[10px] text-[#34455a]">Notifications</strong><p className="mb-0 mt-2 text-[9px] leading-relaxed text-[#7d8b9b]">Doctor directory is up to date. {doctors.length} profiles are registered.</p></div>}
        </div>
        <div className="relative">
          <button onClick={() => { setProfileOpen((open) => !open); setNotificationsOpen(false) }} className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-[#f5f7fa]" aria-label="Open profile menu">
            <span className="grid size-8 place-items-center rounded-full bg-[#2868f0] text-[9px] font-bold text-white">AD</span>
            <span className="hidden text-left sm:block"><strong className="block text-[9px] font-semibold text-[#35465a]">Admin</strong><small className="block text-[8px] text-[#8a98a8]">Hospital staff</small></span>
            <ChevronDown size={12} className="hidden text-[#8a98a8] sm:block" />
          </button>
          {profileOpen && <div className="absolute right-0 top-11 z-40 w-40 rounded-xl border border-[#e5ebf2] bg-white p-1.5 shadow-xl"><button onClick={onBack} className="w-full rounded-lg px-2.5 py-2 text-left text-[9px] text-[#56677d] hover:bg-[#f4f7fb]">Return to admin</button></div>}
        </div>
      </header>

      <aside className={`fixed bottom-0 left-0 top-16 z-40 flex w-[210px] flex-col border-r border-[#e7edf4] bg-white px-3 py-4 shadow-sm transition-transform sm:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <p className="mb-2 px-2 text-[8px] font-bold uppercase tracking-[1.2px] text-[#9aa7b6]">Workspace</p>
        <button onClick={onBack} className="mb-1 flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-left text-[10px] font-medium text-[#748297] transition hover:bg-[#f4f7fb] hover:text-[#2868f0]"><Home size={15} />Dashboard overview</button>
        <button className="flex h-10 items-center gap-2.5 rounded-lg bg-[#edf4ff] px-2.5 text-left text-[10px] font-semibold text-[#2868f0]" aria-current="page"><Stethoscope size={15} />Doctors</button>
        <button onClick={onNurses} className="mt-1 flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-left text-[10px] font-medium text-[#748297] transition hover:bg-[#f4f7fb] hover:text-[#2868f0]"><Users size={15} />Nurse management</button>
        <div className="mt-auto border-t border-[#edf1f5] pt-3">
          <button onClick={onBack} className="flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[10px] font-medium text-[#748297] transition hover:bg-[#f4f7fb] hover:text-[#2868f0]"><Settings size={15} />Administration</button>
        </div>
      </aside>
      {sidebarOpen && <button className="fixed inset-0 z-30 bg-slate-900/20 sm:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar overlay" />}

      <main className="min-h-screen pt-16 sm:ml-[210px]">
        <div className="mx-auto max-w-[1500px] px-3 py-5 sm:px-5 lg:px-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-[9px] font-semibold uppercase tracking-[1.25px] text-[#8795a7]">Clinical staff</span>
              <h1 className="mb-0 mt-1 text-[23px] font-bold tracking-tight text-[#233248]">Doctor Management</h1>
              <p className="mb-0 mt-1 text-[10px] text-[#8997a8] sm:text-[11px]">Manage doctor profiles, credentials, and availability.</p>
              {apiError && <p role="alert" className="mb-0 mt-2 text-[9px] font-medium text-rose-600">{apiError}</p>}
            </div>
            <button onClick={() => openForm()} className="flex h-9 items-center gap-2 rounded-lg bg-[#2868f0] px-3.5 text-[10px] font-semibold text-white shadow-sm shadow-blue-200 transition hover:bg-[#1d56d4]"><Plus size={14} />Add doctor</button>
          </div>

          <section className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Doctor statistics">
            {[
              { label: 'Total doctors', value: doctors.length, helper: 'Registered providers', icon: Users, tone: 'bg-[#edf4ff] text-[#2868f0]' },
              { label: 'Available today', value: availableCount, helper: 'Ready for appointments', icon: Activity, tone: 'bg-[#eaf8f0] text-[#1d9a5c]' },
              { label: 'Specialties', value: new Set(doctors.map((doctor) => doctor.specialization)).size, helper: 'Clinical disciplines', icon: Stethoscope, tone: 'bg-[#f1edff] text-[#7857d8]' },
              { label: 'Departments', value: new Set(doctors.map((doctor) => doctor.department)).size, helper: 'With doctor coverage', icon: Building2, tone: 'bg-[#fff4e8] text-[#d98a22]' },
            ].map(({ label, value, helper, icon: Icon, tone }) => (
              <article key={label} className="rounded-xl border border-[#e7edf4] bg-white p-3.5 shadow-sm sm:p-4">
                <div className="flex items-start justify-between gap-2"><div><p className="mb-0 text-[9px] font-medium text-[#8090a3] sm:text-[10px]">{label}</p><strong className="mt-1 block text-[23px] font-bold leading-tight text-[#263548]">{value}</strong></div><span className={`grid size-9 place-items-center rounded-lg ${tone}`}><Icon size={17} /></span></div>
                <p className="mb-0 mt-2 text-[8px] text-[#99a5b3] sm:text-[9px]">{helper}</p>
              </article>
            ))}
          </section>

          <section className="mb-4 grid gap-4 xl:grid-cols-12" aria-label="Doctor activity charts">
            <article className="rounded-xl border border-[#e7edf4] bg-white p-4 shadow-sm xl:col-span-7">
              <div className="flex items-start justify-between"><div><h2 className="mb-0 text-[12px] font-bold text-[#2b3a4e]">Weekly appointment activity</h2><p className="mb-0 mt-1 text-[9px] text-[#91a0b0]">Appointments across the clinical team</p></div><span className="rounded-lg bg-[#edf4ff] px-2 py-1 text-[8px] font-semibold text-[#2868f0]">This week</span></div>
              <div className="mt-4 flex h-28 items-end justify-around gap-3 border-b border-[#e8edf3] bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_27px,#edf1f6_28px)] px-2">
                {weeklyAppointments.map(({ day, height }, index) => <div key={day} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className={`w-full max-w-8 rounded-t-md ${index % 2 ? 'bg-[#72a2ff]' : 'bg-[#2e70f3]'} ${height}`} /><small className="mb-1 text-[8px] text-[#94a0ae]">{day}</small></div>)}
              </div>
            </article>
            <article className="rounded-xl border border-[#e7edf4] bg-white p-4 shadow-sm xl:col-span-5">
              <div><h2 className="mb-0 text-[12px] font-bold text-[#2b3a4e]">Doctors by department</h2><p className="mb-0 mt-1 text-[9px] text-[#91a0b0]">Current team distribution</p></div>
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
                {departmentStats.map(({ department, count }) => <div key={department}>
                  <div className="mb-1 flex justify-between text-[8px] text-[#748397]"><span>{department}</span><strong className="font-semibold text-[#42546b]">{count}</strong></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#edf1f6]"><span className={`block h-full rounded-full bg-[#4383f5] ${departmentBarWidths[Math.round(count / maxDepartmentCount * 4)] ?? 'w-0'}`} /></div>
                </div>)}
              </div>
            </article>
          </section>

          <section className="overflow-hidden rounded-xl border border-[#e7edf4] bg-white shadow-sm" aria-labelledby="doctor-list-title">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1f5] px-4 py-3.5">
              <div><h2 id="doctor-list-title" className="mb-0 text-[13px] font-bold text-[#2b3a4e]">Doctor list</h2><p className="mb-0 mt-1 text-[9px] text-[#91a0b0]">{filteredDoctors.length} of {doctors.length} doctors</p></div>
              <select aria-label="Filter doctors by availability" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-8 rounded-lg border border-[#e4eaf1] bg-white px-2.5 text-[9px] text-[#617186] outline-none focus:border-[#8db1ff]">
                {['All status', 'Available', 'Unavailable'].map((status) => <option key={status}>{status}</option>)}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead><tr className="bg-[#f8fafc] text-[8px] font-semibold uppercase tracking-wide text-[#93a0af]">
                  <th className="px-4 py-3">Doctor ID</th><th className="px-3 py-3">Doctor name</th><th className="px-3 py-3">Specialization</th><th className="px-3 py-3">Department</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Experience</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Actions</th>
                </tr></thead>
                <tbody>
                  {filteredDoctors.map((doctor) => (
                    <tr key={doctor.id} className="border-t border-[#eff3f7] align-middle hover:bg-[#fbfcfe]">
                      <td className="px-4 py-3 text-[9px] font-semibold text-[#59708d]">{doctor.id}</td>
                      <td className="px-3 py-3"><div className="flex items-center gap-2"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#eaf1ff] text-[9px] font-bold text-[#2868f0]">{doctor.name.replace('Dr. ', '').split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><span className="text-[9px] font-semibold text-[#39495d]">{doctor.name}</span></div></td>
                      <td className="px-3 py-3 text-[9px] text-[#62748a]">{doctor.specialization}</td>
                      <td className="px-3 py-3 text-[9px] text-[#62748a]">{doctor.department}</td>
                      <td className="px-3 py-3 text-[9px] text-[#62748a]">{doctor.phone}</td>
                      <td className="px-3 py-3 text-[9px] text-[#62748a]">{doctor.experience} years</td>
                      <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-[8px] font-semibold ${doctor.status === 'Available' ? 'bg-[#e9f8ef] text-[#238b56]' : 'bg-[#f0f2f5] text-[#788697]'}`}>{doctor.status}</span></td>
                      <td className="px-3 py-3"><div className="flex justify-end gap-1">
                        <button onClick={() => setSelectedDoctorId(doctor.id)} aria-label={`View ${doctor.name}`} title="View" className="grid size-7 place-items-center rounded-md text-[#71839a] hover:bg-[#edf4ff] hover:text-[#2868f0]"><Eye size={13} /></button>
                        <button onClick={() => openForm(doctor)} aria-label={`Edit ${doctor.name}`} title="Edit" className="grid size-7 place-items-center rounded-md text-[#71839a] hover:bg-[#edf4ff] hover:text-[#2868f0]"><Pencil size={13} /></button>
                        <button onClick={() => setDeletingDoctor(doctor)} aria-label={`Delete ${doctor.name}`} title="Delete" className="grid size-7 place-items-center rounded-md text-[#9a8790] hover:bg-rose-50 hover:text-rose-600"><Trash2 size={13} /></button>
                      </div></td>
                    </tr>
                  ))}
                  {filteredDoctors.length === 0 && <tr><td colSpan={8} className="px-4 py-10 text-center text-[10px] text-[#8291a3]">No doctors match your search or filter.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
          <footer className="py-4 text-center text-[8px] text-[#9aa6b4]">AstroCare Hospital Management · Doctor directory</footer>
        </div>
      </main>

      {formOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#15243a]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}>
          <form onSubmit={saveDoctor} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e5ebf2] bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-start justify-between">
              <div><h2 className="mb-0 text-base font-bold text-[#29394e]">{editingDoctor ? 'Edit doctor' : 'Add doctor'}</h2><p className="mb-0 mt-1 text-[9px] text-[#8b99a9]">Enter professional details and account setup information.</p></div>
              <button type="button" onClick={() => setFormOpen(false)} aria-label="Close doctor form" className="grid size-8 place-items-center rounded-lg text-[#7b8998] hover:bg-[#f2f5f8]"><X size={16} /></button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Full name<input required name="name" defaultValue={editingDoctor?.name ?? ''} className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="Dr. Full Name" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Email<input required type="email" name="email" defaultValue={editingDoctor?.email ?? ''} className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="doctor@hospital.example" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Phone number<input required name="phone" defaultValue={editingDoctor?.phone ?? ''} className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="+1 (555) 000-0000" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Gender<select name="gender" defaultValue={editingDoctor?.gender ?? 'Female'} className="h-9 rounded-lg border border-[#e2e8ef] bg-white px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]"><option>Female</option><option>Male</option><option>Non-binary</option><option>Prefer not to say</option></select></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Specialization<select name="specialization" defaultValue={editingDoctor?.specialization ?? specializations[0]} className="h-9 rounded-lg border border-[#e2e8ef] bg-white px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]">{specializations.map((specialization) => <option key={specialization}>{specialization}</option>)}</select></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Department<select name="department" defaultValue={editingDoctor?.department ?? departments[0]} className="h-9 rounded-lg border border-[#e2e8ef] bg-white px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]">{departments.map((department) => <option key={department}>{department}</option>)}</select></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Qualification<input required name="qualification" defaultValue={editingDoctor?.qualification ?? ''} className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="MD, board certification" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">License number<input required name="licenseNumber" defaultValue={editingDoctor?.licenseNumber ?? ''} className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder="Professional license ID" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Experience years<input required min="0" type="number" name="experience" defaultValue={editingDoctor?.experience ?? 0} className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a]">Availability status<select name="status" defaultValue={editingDoctor?.status ?? 'Available'} className="h-9 rounded-lg border border-[#e2e8ef] bg-white px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]"><option>Available</option><option>Unavailable</option></select></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#64758a] sm:col-span-2">Password / account setup<input required={!editingDoctor} minLength={10} type="password" name="password" autoComplete="new-password" className="h-9 rounded-lg border border-[#e2e8ef] px-3 text-[10px] text-[#34455a] outline-none focus:border-[#83aaff]" placeholder={editingDoctor ? 'Leave blank to keep current password' : 'At least 10 characters'} /><span className="text-[8px] font-normal text-[#9aa6b4]">Passwords are sent securely and stored only as salted hashes.</span></label>
            </div>
            {formError && <p role="alert" className="mb-0 mt-3 text-[9px] font-medium text-rose-600">{formError}</p>}
            <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-[#e2e8ef] px-3.5 py-2 text-[9px] font-medium text-[#68798d] hover:bg-[#f8fafc]">Cancel</button><button type="submit" className="flex items-center gap-1.5 rounded-lg bg-[#2868f0] px-3.5 py-2 text-[9px] font-semibold text-white hover:bg-[#1d56d4]"><Plus size={12} />{editingDoctor ? 'Save changes' : 'Add doctor'}</button></div>
          </form>
        </div>
      )}

      {selectedDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15243a]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSelectedDoctorId('') }}>
          <section role="dialog" aria-modal="true" aria-labelledby="doctor-details-title" className="w-full max-w-md rounded-2xl border border-[#e5ebf2] bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between"><div><span className="text-[8px] font-semibold uppercase tracking-wide text-[#2868f0]">{selectedDoctor.id}</span><h2 id="doctor-details-title" className="mb-0 mt-1 text-sm font-bold text-[#2b3a4e]">{selectedDoctor.name}</h2><p className="mb-0 mt-1 text-[9px] text-[#8c99a9]">{selectedDoctor.specialization} · {selectedDoctor.department}</p></div><button onClick={() => setSelectedDoctorId('')} aria-label="Close doctor details" className="grid size-8 place-items-center rounded-lg text-[#7b8998] hover:bg-[#f2f5f8]"><X size={16} /></button></div>
            <div className="mt-4 space-y-3 border-t border-[#edf1f5] pt-4 text-[9px] text-[#65768b]">
              <p className="flex items-center gap-2"><Mail size={13} className="text-[#8b9bb0]" />{selectedDoctor.email}</p><p className="flex items-center gap-2"><Phone size={13} className="text-[#8b9bb0]" />{selectedDoctor.phone}</p><p className="flex items-center gap-2"><UserRound size={13} className="text-[#8b9bb0]" />{selectedDoctor.gender} · {selectedDoctor.experience} years experience</p><p className="flex items-center gap-2"><Building2 size={13} className="text-[#8b9bb0]" />{selectedDoctor.qualification} · License {selectedDoctor.licenseNumber}</p><p className="flex items-center gap-2"><Clock3 size={13} className="text-[#8b9bb0]" />{selectedDoctor.status}</p>
            </div>
            <div className="mt-5 flex justify-end"><button onClick={() => { openForm(selectedDoctor); setSelectedDoctorId('') }} className="rounded-lg bg-[#2868f0] px-3.5 py-2 text-[9px] font-semibold text-white hover:bg-[#1d56d4]">Edit doctor</button></div>
          </section>
        </div>
      )}

      {deletingDoctor && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#15243a]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setDeletingDoctor(null) }}>
          <section role="alertdialog" aria-modal="true" aria-labelledby="delete-doctor-title" className="w-full max-w-sm rounded-2xl border border-[#e5ebf2] bg-white p-5 shadow-2xl">
            <h2 id="delete-doctor-title" className="mb-0 text-sm font-bold text-[#2b3a4e]">Delete doctor?</h2><p className="mb-0 mt-2 text-[10px] leading-relaxed text-[#748397]">Remove {deletingDoctor.name} from this demo directory? This action cannot be undone.</p>
            <div className="mt-5 flex justify-end gap-2"><button onClick={() => setDeletingDoctor(null)} className="rounded-lg border border-[#e2e8ef] px-3.5 py-2 text-[9px] font-medium text-[#68798d] hover:bg-[#f8fafc]">Cancel</button><button onClick={removeDoctor} className="rounded-lg bg-rose-600 px-3.5 py-2 text-[9px] font-semibold text-white hover:bg-rose-700">Delete doctor</button></div>
          </section>
        </div>
      )}
    </div>
  )
}

export default DoctorDashboard