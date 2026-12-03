import { useState } from 'react'
import {
  Activity,
  Bell,
  Bed,
  Building2,
  CalendarDays,
  CalendarCheck,
  ChevronDown,
  ChevronsRight,
  ClipboardPlus,
  DollarSign,
  FileText,
  FlaskConical,
  HeartPulse,
  Home,
  Menu,
  Moon,
  MoreHorizontal,
  Pill,
  Search,
  Settings,
  ShieldPlus,
  Users,
  ChartNoAxesCombined,
  UserRound,
  UserRoundCheck,
  UserRoundPlus,
} from 'lucide-react'

const admissions = [21, 29, 69, 61, 38, 64, 46, 25, 65, 67, 63, 53, 39, 21, 63, 41, 37, 20, 52, 61, 63, 43, 29, 58, 21, 50, 42, 44, 22, 56, 50]
const appointmentTypes = [
  { label: 'General', value: 65, color: '#6555ee' },
  { label: 'Cardiology', value: 59, color: '#12bd89' },
  { label: 'Pediatrics', value: 80, color: '#4388fa' },
  { label: 'Orthopedics', value: 81, color: '#ffa20c' },
  { label: 'Dermatology', value: 56, color: '#f34850' },
]

const sidebarItems = [
  { label: 'Overview', icon: Home, color: 'blue' },
  { label: 'Users', icon: Users, color: 'green' },
  { label: 'Staff', icon: UserRoundPlus, color: 'red' },
  { label: 'Departments', icon: Building2, color: 'teal' },
  { label: 'Reports', icon: ChartNoAxesCombined, color: 'yellow' },
  { label: 'System Settings', icon: Settings, color: 'purple' },
  { label: 'Appointments', icon: CalendarDays, color: 'orange' },
  { label: 'Billing', icon: FileText, color: 'mint' },
  { label: 'Pharmacy', icon: Pill, color: 'indigo' },
  { label: 'Records', icon: ClipboardPlus, color: 'sky' },
]

const adminModules = [
  { label: 'Users', description: 'Manage accounts and access roles', icon: Users, color: 'module-purple' },
  { label: 'Staff', description: 'Staff directory and availability', icon: UserRoundCheck, color: 'module-green' },
  { label: 'Departments', description: 'Clinical units and services', icon: Building2, color: 'module-blue' },
  { label: 'Reports', description: 'Operational and financial insights', icon: ChartNoAxesCombined, color: 'module-orange' },
  { label: 'System settings', description: 'Configure your hospital workspace', icon: Settings, color: 'module-red' },
]

function makeLinePath(values: number[]) {
  const width = 620
  const height = 250
  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width
      const y = height - ((value - 20) / 50) * height
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
}

function AdmissionsChart() {
  const line = makeLinePath(admissions)
  const area = `${line} L 620 250 L 0 250 Z`

  return (
    <section className="chart-card admissions-card" aria-labelledby="admissions-title">
      <div className="chart-heading">
        <div>
          <h2 id="admissions-title">Patient Admissions</h2>
          <span className="chart-period">Last 30 days</span>
        </div>
        <button className="icon-button chart-menu" aria-label="Admissions chart options">
          <MoreHorizontal size={19} />
        </button>
      </div>
      <div className="chart-wrap">
        <div className="y-labels" aria-hidden="true">
          {[70, 60, 50, 40, 30, 20].map((label) => <span key={label}>{label}</span>)}
        </div>
        <svg className="line-chart" viewBox="0 0 620 286" role="img" aria-label="Patient admissions fluctuated between 20 and 70 each day over the last 30 days">
          <defs>
            <linearGradient id="admissions-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#705fff" stopOpacity=".22" />
              <stop offset="100%" stopColor="#705fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 50, 100, 150, 200, 250].map((y) => (
            <line key={y} x1="0" x2="620" y1={y} y2={y} className="chart-gridline" />
          ))}
          <path d={area} fill="url(#admissions-fill)" transform="translate(0 18)" />
          <path d={line} className="admissions-line" transform="translate(0 18)" />
          {admissions.map((value, index) => {
            const x = (index / (admissions.length - 1)) * 620
            const y = 250 - ((value - 20) / 50) * 250 + 18
            return index % 5 === 0 || index === admissions.length - 1
              ? <circle key={index} cx={x} cy={y} r="3" className="chart-point" />
              : null
          })}
          <g className="x-labels" aria-hidden="true">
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
    <section className="chart-card appointment-card" aria-labelledby="appointments-title">
      <div className="chart-heading">
        <div>
          <h2 id="appointments-title">Appointment Types</h2>
          <span className="chart-period">By department this month</span>
        </div>
        <button className="icon-button chart-menu" aria-label="Appointment chart options">
          <MoreHorizontal size={19} />
        </button>
      </div>
      <div className="bar-chart" role="img" aria-label="Appointments by department: General 65, Cardiology 59, Pediatrics 80, Orthopedics 81, Dermatology 56">
        <div className="bar-y-labels" aria-hidden="true">
          {[90, 80, 70, 60, 50, 40, 30, 20, 10, 0].map((label) => <span key={label}>{label}</span>)}
        </div>
        <div className="bar-plot">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((line) => <i key={line} style={{ bottom: `${line * 10}%` }} />)}
          <div className="bar-columns">
            {appointmentTypes.map((item) => (
              <div className="bar-column" key={item.label}>
                <span className="bar-value">{item.value}</span>
                <div className="bar" style={{ height: `${item.value}%`, backgroundColor: item.color }} />
                <span className="bar-label">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function AdminDashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeSection, setActiveSection] = useState('Overview')
  const [activeModule, setActiveModule] = useState('')
  const [activeTopLink, setActiveTopLink] = useState('Patients')
  const [search, setSearch] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

  return (
    <div className={`dashboard-shell${sidebarOpen ? '' : ' sidebar-collapsed'}`}>
      <header className="topbar">
        <a className="brand" href="#" aria-label="AstroCare home">
          <span className="brand-symbol"><ShieldPlus size={19} strokeWidth={2.8} /></span>
          <span>AstroCare</span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          {[
            { label: 'Patients', icon: Users, color: 'nav-purple' },
            { label: 'Appointments', icon: CalendarCheck, color: 'nav-green' },
            { label: 'Lab', icon: FlaskConical, color: 'nav-blue' },
            { label: 'Pharmacy', icon: Pill, color: 'nav-violet' },
            { label: 'Admin', icon: Settings, color: 'nav-red' },
          ].map(({ label, icon: Icon, color }) => (
            <button
              className={`top-nav-item ${activeTopLink === label ? 'top-nav-active' : ''}`}
              key={label}
              onClick={() => setActiveTopLink(label)}
            >
              <Icon size={15} className={color} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <label className="search-box">
          <span className="sr-only">Search patients and reports</span>
          <input
            type="search"
            placeholder="Search patients, reports..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Search size={18} />
        </label>
        <div className="top-actions">
          <div className="notification-wrap">
            <button
              className={`icon-button top-action-button${notificationsOpen ? ' action-selected' : ''}`}
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen(!notificationsOpen)}
            >
              <Bell size={18} />
              <span className="notification-dot" />
            </button>
            {notificationsOpen && (
              <div className="notification-popover">
                <strong>Notifications</strong>
                <p>All caught up. New updates will appear here.</p>
              </div>
            )}
          </div>
          <button className="icon-button top-action-button theme-button" aria-label="Dark theme enabled">
            <Moon size={18} fill="currentColor" />
          </button>
          <button className="profile-button" aria-label="Admin account">
            <span className="avatar"><HeartPulse size={19} /></span>
            <span className="profile-name">admin</span>
            <ChevronDown size={14} />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <button
          className="sidebar-toggle"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {sidebarOpen ? <ChevronsRight size={20} /> : <Menu size={19} />}
        </button>
        <nav className="side-nav" aria-label="Dashboard sections">
          {sidebarItems.map(({ label, icon: Icon, color }) => (
            <button
              key={label}
              className={`side-nav-item ${color}${activeSection === label ? ' side-nav-active' : ''}`}
              title={label}
              aria-label={label}
              onClick={() => setActiveSection(label)}
            >
              <Icon size={18} strokeWidth={2.4} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="side-nav-item building-item" title="Facilities" aria-label="Facilities">
            <Home size={18} />
            <span>Facilities</span>
            <span className="side-badge">3 <small>Low</small></span>
          </button>
          <button className="side-nav-item analytics-item" title="Analytics" aria-label="Analytics">
            <Activity size={18} />
            <span>Analytics</span>
            <span className="new-badge">New</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="page-heading">
          <div>
            <div className="eyebrow"><span className="status-pulse" /> HOSPITAL MANAGEMENT</div>
            <h1>Hospital Admin Dashboard</h1>
            <p>Welcome back, <strong>Dr. Administrator.</strong> Here&apos;s your hospital overview.</p>
          </div>
          <div className="heading-meta">
            <span className="date-pill"><CalendarDays size={15} />{dateLabel}</span>
            <span className="updated-label"><span className="updated-dot" />Updated just now</span>
          </div>
        </div>

        <section className="stats-grid" aria-label="Hospital statistics">
          <article className="stat-card stat-patients">
            <div className="stat-copy">
              <span className="stat-label">Total Patients</span>
              <strong className="stat-value">2,548</strong>
              <span className="stat-trend trend-up">↑ 12.5% <span>Last 30 days</span></span>
            </div>
            <span className="stat-icon"><UserRound size={23} /><UserRoundPlus size={15} /></span>
            <div className="stat-sparkline"><svg viewBox="0 0 100 25" aria-hidden="true"><path d="M0 21 C15 18 14 13 27 16 S43 10 54 13 S68 3 79 9 S90 5 100 2" /></svg></div>
          </article>
          <article className="stat-card stat-appointments">
            <div className="stat-copy">
              <span className="stat-label">Today&apos;s Appointments</span>
              <strong className="stat-value">84</strong>
              <span className="stat-trend trend-down">↓ 3.2% <span>From yesterday</span></span>
            </div>
            <span className="stat-icon"><CalendarCheck size={23} /></span>
            <div className="stat-sparkline"><svg viewBox="0 0 100 25" aria-hidden="true"><path d="M0 4 C15 6 19 10 30 7 S45 14 54 12 S68 20 78 14 S91 19 100 22" /></svg></div>
          </article>
          <article className="stat-card stat-staff">
            <div className="stat-copy">
              <span className="stat-label">Available Staff</span>
              <strong className="stat-value">62</strong>
              <span className="stat-trend trend-up">↑ 8.7% <span>This week</span></span>
            </div>
            <span className="stat-icon"><UserRoundCheck size={23} /></span>
            <div className="stat-sparkline"><svg viewBox="0 0 100 25" aria-hidden="true"><path d="M0 20 C10 18 16 22 24 14 S42 17 51 9 S69 12 78 7 S88 8 100 2" /></svg></div>
          </article>
          <article className="stat-card stat-occupancy">
            <div className="stat-copy">
              <span className="stat-label">Bed Occupancy</span>
              <strong className="stat-value">82%</strong>
              <span className="stat-trend trend-alert">↑ 5.1% <span>Capacity</span></span>
            </div>
            <span className="stat-icon"><Bed size={24} /></span>
            <div className="occupancy-track"><span /></div>
          </article>
          <article className="stat-card stat-revenue">
            <div className="revenue-top">
              <span className="stat-label">Monthly Revenue</span>
              <span className="stat-icon"><DollarSign size={23} /></span>
            </div>
            <div className="revenue-total"><strong>$983.2K</strong><span>↗ 8.1%</span></div>
            <span className="revenue-note">$86.4K more than last month</span>
            <div className="revenue-progress"><span /></div>
          </article>
        </section>

        <section className="admin-modules" aria-labelledby="admin-modules-title">
          <div className="modules-heading">
            <div>
              <span className="section-kicker">WORKSPACE</span>
              <h2 id="admin-modules-title">Administration</h2>
            </div>
            <span className="modules-caption">Manage your hospital operations</span>
          </div>
          <div className="modules-grid">
            {adminModules.map(({ label, description, icon: Icon, color }) => (
              <button
                className={`module-card ${activeModule === label ? 'module-selected' : ''}`}
                key={label}
                onClick={() => {
                  setActiveModule(label)
                  setActiveSection(label === 'System settings' ? 'System Settings' : label)
                }}
                aria-pressed={activeModule === label}
              >
                <span className={`module-icon ${color}`}><Icon size={18} /></span>
                <span className="module-copy"><strong>{label}</strong><small>{description}</small></span>
                <ChevronDown className="module-arrow" size={15} />
              </button>
            ))}
          </div>
          {activeModule && (
            <p className="module-feedback" role="status">
              <span className="online-dot" /> {activeModule} selected. Use the navigation to manage this area.
            </p>
          )}
        </section>

        <div className="charts-grid">
          <AdmissionsChart />
          <AppointmentChart />
        </div>

        <section className="activity-strip" aria-label="Hospital status">
          <div className="activity-icon"><Activity size={17} /></div>
          <div className="activity-copy"><strong>Hospital status</strong><span>Everything is running smoothly</span></div>
          <span className="activity-separator" />
          <span className="activity-detail"><span className="online-dot" /> All systems operational</span>
          <button className="activity-link">View reports <ChevronDown size={14} /></button>
        </section>
        <footer className="dashboard-footer">AstroCare Hospital Management <span>•</span> Secure admin portal</footer>
      </main>
    </div>
  )
}

export default AdminDashboard