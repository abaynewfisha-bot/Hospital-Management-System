import { useEffect, useState } from 'react'
import AdminDashboard from './views/admin/AdminDashboard'
import AppointmentManagement from './views/appointments/AppointmentManagement'
import BillingDashboard from './views/billing/BillingDashboard'
import DoctorDashboard from './views/doctor/DoctorDashboard'
import LaboratoryDashboard from './views/laboratory/LaboratoryDashboard'
import Login from './views/auth/Login'
import MedicalRecordsDashboard from './views/medical-records/MedicalRecordsDashboard'
import PatientManagement from './views/patients/PatientManagement'
import PharmacyDashboard from './views/pharmacy/PharmacyDashboard'
import ReceptionistDashboard from './views/receptionist/ReceptionistDashboard'
import ReportsDashboard from './views/reports/ReportsDashboard'
import type { User } from './models/user'
import { accessTokenKey, ApiError, isLocalDemoMode } from './services/api'
import { getCurrentUser, logout } from './services/authService'

type Workspace = 'home' | 'patients' | 'appointments' | 'pharmacy' | 'laboratory' | 'medicalRecords' | 'billing' | 'reports'
type ColorTheme = 'dark' | 'light'
const colorThemeKey = 'hms.colorTheme'

function getInitialTheme(): ColorTheme {
  return window.localStorage.getItem(colorThemeKey) === 'light' ? 'light' : 'dark'
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [theme, setTheme] = useState<ColorTheme>(getInitialTheme)
  const [checkingSession, setCheckingSession] = useState(() => !isLocalDemoMode && Boolean(window.localStorage.getItem(accessTokenKey)))
  const [sessionError, setSessionError] = useState('')
  const [workspace, setWorkspace] = useState<Workspace>('home')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    window.localStorage.setItem(colorThemeKey, theme)
  }, [theme])

  useEffect(() => {
    if (isLocalDemoMode) return
    const token = window.localStorage.getItem(accessTokenKey)
    if (!token) return
    getCurrentUser()
      .then(setUser)
      .catch((error: unknown) => {
        setSessionError(error instanceof Error ? error.message : 'Could not verify your session.')
        if (error instanceof ApiError && error.status === 401) {
          window.localStorage.removeItem(accessTokenKey)
        }
      })
      .finally(() => setCheckingSession(false))
  }, [])

  const signOut = async () => {
    if (!isLocalDemoMode) {
      try {
        await logout()
      } catch {
        window.localStorage.removeItem(accessTokenKey)
      }
    }
    setWorkspace('home')
    setUser(null)
  }

  if (checkingSession) {
    return <main className="grid min-h-screen place-items-center text-sm text-slate-500">Checking your session…</main>
  }
  if (!user) return <Login initialError={sessionError} onLogin={setUser} />

  const home = () => {
    switch (user.role) {
      case 'receptionist':
        return <ReceptionistDashboard onBack={() => setWorkspace('home')} onLogout={signOut} onPatients={() => setWorkspace('patients')} onAppointments={() => setWorkspace('appointments')} />
      case 'doctor':
        return <DoctorDashboard onBack={() => setWorkspace('home')} onLogout={signOut} />
      case 'nurse':
        return <MedicalRecordsDashboard onBack={() => setWorkspace('home')} onLogout={signOut} onPatients={() => setWorkspace('patients')} onAppointments={() => setWorkspace('appointments')} onPharmacy={() => setWorkspace('pharmacy')} onLaboratory={() => setWorkspace('laboratory')} onBilling={() => setWorkspace('billing')} onReports={() => setWorkspace('reports')} />
      case 'pharmacist':
        return <PharmacyDashboard onBack={() => setWorkspace('home')} onLogout={signOut} onBilling={() => setWorkspace('billing')} onReports={() => setWorkspace('reports')} />
      case 'lab_technician':
        return <LaboratoryDashboard onBack={() => setWorkspace('home')} onLogout={signOut} onPharmacy={() => setWorkspace('pharmacy')} onPatients={() => setWorkspace('patients')} onAppointments={() => setWorkspace('appointments')} onMedicalRecords={() => setWorkspace('medicalRecords')} onBilling={() => setWorkspace('billing')} onReports={() => setWorkspace('reports')} />
      case 'accountant':
        return <BillingDashboard onBack={() => setWorkspace('home')} onLogout={signOut} onPatients={() => setWorkspace('patients')} onAppointments={() => setWorkspace('appointments')} onPharmacy={() => setWorkspace('pharmacy')} onLaboratory={() => setWorkspace('laboratory')} onMedicalRecords={() => setWorkspace('medicalRecords')} onReports={() => setWorkspace('reports')} />
      default:
        return <AdminDashboard
          onLogout={signOut}
          theme={theme}
          onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
        />
    }
  }

  const returnHome = () => setWorkspace('home')
  const toPatients = () => setWorkspace('patients')
  const toAppointments = () => setWorkspace('appointments')
  const toPharmacy = () => setWorkspace('pharmacy')
  const toLaboratory = () => setWorkspace('laboratory')
  const toMedicalRecords = () => setWorkspace('medicalRecords')
  const toBilling = () => setWorkspace('billing')
  const toReports = () => setWorkspace('reports')
  const demoNotice = isLocalDemoMode
    ? <div className="fixed inset-x-0 top-0 z-[100] bg-amber-500 px-3 py-1.5 text-center text-[10px] font-semibold text-amber-950">LOCAL DEMO MODE · Sample data only · Backend access disabled</div>
    : null

  if (workspace === 'patients') {
    return <>{demoNotice}<PatientManagement onBack={returnHome} onPharmacy={toPharmacy} onLaboratory={toLaboratory} onAppointments={toAppointments} onMedicalRecords={toMedicalRecords} onBilling={toBilling} onReports={toReports} /></>
  }
  if (workspace === 'appointments') {
    return <>{demoNotice}<AppointmentManagement onBack={returnHome} onPatients={toPatients} onPharmacy={toPharmacy} onLaboratory={toLaboratory} onMedicalRecords={toMedicalRecords} onBilling={toBilling} onReports={toReports} /></>
  }
  if (workspace === 'pharmacy') return <>{demoNotice}<PharmacyDashboard onBack={returnHome} onBilling={toBilling} onReports={toReports} /></>
  if (workspace === 'laboratory') {
    return <>{demoNotice}<LaboratoryDashboard onBack={returnHome} onPharmacy={toPharmacy} onPatients={toPatients} onAppointments={toAppointments} onMedicalRecords={toMedicalRecords} onBilling={toBilling} onReports={toReports} /></>
  }
  if (workspace === 'medicalRecords') {
    return <>{demoNotice}<MedicalRecordsDashboard onBack={returnHome} onPatients={toPatients} onAppointments={toAppointments} onPharmacy={toPharmacy} onLaboratory={toLaboratory} onBilling={toBilling} onReports={toReports} /></>
  }
  if (workspace === 'billing') {
    return <>{demoNotice}<BillingDashboard onBack={returnHome} onPatients={toPatients} onAppointments={toAppointments} onPharmacy={toPharmacy} onLaboratory={toLaboratory} onMedicalRecords={toMedicalRecords} onReports={toReports} /></>
  }
  if (workspace === 'reports') {
    return <>{demoNotice}<ReportsDashboard onBack={returnHome} onPatients={toPatients} onAppointments={toAppointments} onBilling={toBilling} onMedicalRecords={toMedicalRecords} onLaboratory={toLaboratory} onPharmacy={toPharmacy} onStaff={returnHome} /></>
  }
  return <>{demoNotice}{home()}</>
}

export default App