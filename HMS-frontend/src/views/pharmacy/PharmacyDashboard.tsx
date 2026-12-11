import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Boxes,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBasket,
  Store,
  ShieldCheck,
  ShoppingCart,
  Truck,
  X,
  Download,
} from 'lucide-react'
import { Prescriptions } from '../prescriptions/Prescriptions'
import { pharmacyService } from '../../services/pharmacyService'
import { isLocalDemoMode } from '../../services/api'
import type { Medicine as ApiMedicine, Prescription as ApiPrescription } from '../../models/pharmacy'

type PharmacyPage = 'Dashboard' | 'Inventory' | 'Purchases' | 'Sales' | 'Suppliers' | 'Reports' | 'Settings' | 'Prescriptions'
type Medicine = {
  id?: string
  recordId?: number
  sku?: string
  name: string
  category: string
  batch: string
  expiry: string
  stock: number
  reorderAt: number
}

type PharmacyPrescription = {
  id: string
  recordId?: number
  patient: string
  medicine: string
  quantity: string
  prescriber: string
  date: string
  status: string
  medicineCount?: number
  medicines?: string[]
}

function mapMedicine(medicine: ApiMedicine): Medicine {
  return {
    id: String(medicine.id),
    recordId: medicine.id,
    sku: medicine.sku,
    name: medicine.name,
    category: medicine.category,
    batch: medicine.sku,
    expiry: medicine.nextExpiry ? new Date(`${medicine.nextExpiry.slice(0, 10)}T00:00:00`).toLocaleDateString() : '—',
    stock: medicine.stockOnHand,
    reorderAt: medicine.reorderLevel,
  }
}

function mapPrescription(prescription: ApiPrescription): PharmacyPrescription {
  return {
    id: prescription.prescriptionNumber,
    recordId: prescription.id,
    patient: `${prescription.patientFirstName ?? ''} ${prescription.patientLastName ?? ''}`.trim() || prescription.patientNumber || 'Patient',
    medicine: `${prescription.medicineCount ?? 0} prescribed`,
    quantity: `${prescription.medicineCount ?? 0} medicines`,
    prescriber: `${prescription.doctorFirstName ?? ''} ${prescription.doctorLastName ?? ''}`.trim() || 'Doctor',
    date: new Date(prescription.prescribedAt).toLocaleDateString(),
    status: prescription.status.charAt(0).toUpperCase() + prescription.status.slice(1),
    medicineCount: prescription.medicineCount ?? 0,
  }
}

const initialMedicines: Medicine[] = [
  { name: 'Amoxicillin 250mg', category: 'Antibiotic', batch: 'A-9041', expiry: '18 Dec 2026', stock: 4, reorderAt: 20 },
  { name: 'Ibuprofen 400mg', category: 'Analgesic', batch: 'I-7741', expiry: '09 Jan 2027', stock: 6, reorderAt: 18 },
  { name: 'Paracetamol 500mg', category: 'Analgesic', batch: 'P-2291', expiry: '12 Feb 2027', stock: 18, reorderAt: 20 },
  { name: 'ORS Sachets', category: 'Hydration', batch: 'O-5567', expiry: '15 Jan 2027', stock: 0, reorderAt: 12 },
  { name: 'Metformin 500mg', category: 'Antidiabetic', batch: 'M-3320', expiry: '21 Jul 2027', stock: 22, reorderAt: 15 },
  { name: 'Vitamin D3 60K', category: 'Vitamin', batch: 'V-9920', expiry: '20 Aug 2027', stock: 31, reorderAt: 16 },
  { name: 'Cetirizine 10mg', category: 'Antihistamine', batch: 'C-1804', expiry: '06 Oct 2027', stock: 42, reorderAt: 18 },
  { name: 'Atorvastatin 20mg', category: 'Cardiac', batch: 'AT-0482', expiry: '11 Nov 2027', stock: 28, reorderAt: 12 },
]

const initialPrescriptions: PharmacyPrescription[] = [
  { id: 'RX-10482', patient: 'Ava Johnson', medicine: 'Amoxicillin 250mg', quantity: '21 capsules', prescriber: 'Dr. Morgan', date: 'Today, 10:42 AM', status: 'Ready' },
  { id: 'RX-10481', patient: 'Noah Williams', medicine: 'Metformin 500mg', quantity: '60 tablets', prescriber: 'Dr. Patel', date: 'Today, 10:18 AM', status: 'Pending' },
  { id: 'RX-10480', patient: 'Mia Brown', medicine: 'Ibuprofen 400mg', quantity: '12 tablets', prescriber: 'Dr. Chen', date: 'Today, 9:56 AM', status: 'Dispensed' },
  { id: 'RX-10479', patient: 'Liam Davis', medicine: 'Vitamin D3 60K', quantity: '4 capsules', prescriber: 'Dr. Morgan', date: 'Today, 9:24 AM', status: 'Pending' },
  { id: 'RX-10478', patient: 'Sophia Wilson', medicine: 'Cetirizine 10mg', quantity: '30 tablets', prescriber: 'Dr. Lewis', date: 'Today, 8:51 AM', status: 'Dispensed' },
]

const initialPurchases = [
  { id: 'PO-2081', supplier: 'MedCore Distributors', items: 12, amount: 'Rs 42,800', expected: 'Today', status: 'In transit' },
  { id: 'PO-2080', supplier: 'HealthFirst Pharma', items: 8, amount: 'Rs 18,450', expected: 'Today', status: 'Pending' },
  { id: 'PO-2079', supplier: 'GreenCross Medical', items: 16, amount: 'Rs 56,200', expected: 'Yesterday', status: 'Received' },
  { id: 'PO-2078', supplier: 'MedCore Distributors', items: 6, amount: 'Rs 12,600', expected: '28 Jun 2026', status: 'Received' },
]

const salesRecords = [
  { id: 'INV-8421', customer: 'Walk-in customer', items: 3, total: 'Rs 1,250', time: '10:42 AM', payment: 'Paid' },
  { id: 'INV-8420', customer: 'Ava Johnson', items: 2, total: 'Rs 840', time: '10:18 AM', payment: 'Paid' },
  { id: 'INV-8419', customer: 'Walk-in customer', items: 1, total: 'Rs 320', time: '9:56 AM', payment: 'Paid' },
  { id: 'INV-8418', customer: 'Noah Williams', items: 4, total: 'Rs 2,180', time: '9:24 AM', payment: 'Pending' },
]

const suppliers = [
  { name: 'MedCore Distributors', contact: 'orders@medcore.example', products: 84, lastOrder: 'Today', status: 'Active' },
  { name: 'HealthFirst Pharma', contact: 'supply@healthfirst.example', products: 62, lastOrder: 'Yesterday', status: 'Active' },
  { name: 'GreenCross Medical', contact: 'team@greencross.example', products: 47, lastOrder: '28 Jun 2026', status: 'Active' },
  { name: 'WellSpring Labs', contact: 'sales@wellspring.example', products: 29, lastOrder: '22 Jun 2026', status: 'Review' },
]

const salesBars = [
  { day: '01 Jun', sales: 'h-[45%]', purchases: 'h-[31%]' },
  { day: '05 Jun', sales: 'h-[62%]', purchases: 'h-[40%]' },
  { day: '09 Jun', sales: 'h-[51%]', purchases: 'h-[35%]' },
  { day: '13 Jun', sales: 'h-[75%]', purchases: 'h-[47%]' },
  { day: '17 Jun', sales: 'h-[59%]', purchases: 'h-[42%]' },
  { day: '21 Jun', sales: 'h-[84%]', purchases: 'h-[53%]' },
  { day: '25 Jun', sales: 'h-[69%]', purchases: 'h-[45%]' },
  { day: '29 Jun', sales: 'h-[91%]', purchases: 'h-[61%]' },
]

function StockCategoryChart() {
  return (
    <section className="rounded-2xl border border-[#e5ebe8] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="m-0 text-sm font-bold text-[#1b2b26]">Stock by Category</h2>
          <p className="mb-0 mt-1 text-[10px] text-[#81908a]">Current inventory distribution</p>
        </div>
        <button className="rounded-lg p-1.5 text-[#778781] transition hover:bg-[#f1f5f3]" aria-label="More stock category options">
          <ChevronDown size={16} />
        </button>
      </div>
      <div className="flex min-h-[178px] items-center justify-center gap-5">
        <div className="relative grid size-32 shrink-0 place-items-center">
          <svg className="size-full -rotate-90" viewBox="0 0 100 100" role="img" aria-label="Stock category distribution: antibiotics 26 percent, analgesics 22 percent, vitamins 18 percent, cardiac 17 percent, others 17 percent">
            <circle cx="50" cy="50" r="36" fill="none" stroke="#e8efeb" strokeWidth="12" />
            <circle cx="50" cy="50" r="36" fill="none" stroke="#169b67" strokeWidth="12" strokeDasharray="58.8 226.2" strokeDashoffset="0" />
            <circle cx="50" cy="50" r="36" fill="none" stroke="#54b88a" strokeWidth="12" strokeDasharray="49.8 226.2" strokeDashoffset="-58.8" />
            <circle cx="50" cy="50" r="36" fill="none" stroke="#e4a834" strokeWidth="12" strokeDasharray="40.7 226.2" strokeDashoffset="-108.6" />
            <circle cx="50" cy="50" r="36" fill="none" stroke="#4686c9" strokeWidth="12" strokeDasharray="38.4 226.2" strokeDashoffset="-149.3" />
            <circle cx="50" cy="50" r="36" fill="none" stroke="#9eaaa5" strokeWidth="12" strokeDasharray="38.5 226.2" strokeDashoffset="-187.7" />
          </svg>
          <div className="absolute text-center">
            <strong className="block text-lg font-bold text-[#20322b]">2,480</strong>
            <span className="text-[9px] text-[#81908a]">items</span>
          </div>
        </div>
        <ul className="m-0 grid list-none gap-2.5 p-0 text-[10px] text-[#66756f]">
          {[
            ['Antibiotics', '26%', 'bg-[#169b67]'],
            ['Analgesics', '22%', 'bg-[#54b88a]'],
            ['Vitamins', '18%', 'bg-[#e4a834]'],
            ['Cardiac', '17%', 'bg-[#4686c9]'],
            ['Others', '17%', 'bg-[#9eaaa5]'],
          ].map(([label, percent, color]) => (
            <li className="flex min-w-[116px] items-center gap-2" key={label}>
              <span className={`size-2 rounded-full ${color}`} />
              <span>{label}</span>
              <strong className="ml-auto font-semibold text-[#405149]">{percent}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function SalesChart() {
  return (
    <section className="rounded-2xl border border-[#e5ebe8] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="m-0 text-sm font-bold text-[#1b2b26]">Sales &amp; Purchases</h2>
          <p className="mb-0 mt-1 text-[10px] text-[#81908a]">Last 30 days</p>
        </div>
        <div className="flex gap-3 text-[9px] text-[#63736b]">
          <span className="flex items-center gap-1"><i className="size-2 rounded-full bg-[#169b67]" />Sales</span>
          <span className="flex items-center gap-1"><i className="size-2 rounded-full bg-[#b8d7c6]" />Purchases</span>
        </div>
      </div>
      <div className="relative mt-4 h-[158px]">
        <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
          {[0, 1, 2, 3].map((line) => <span className="border-t border-dashed border-[#e8eeeb]" key={line} />)}
        </div>
        <div className="absolute inset-x-1 bottom-0 top-1 flex items-end justify-around">
          {salesBars.map(({ day, sales, purchases }) => (
            <div className="flex h-full w-[8%] items-end justify-center gap-1" key={day}>
              <span className={`w-[42%] rounded-t-sm bg-[#169b67] transition hover:bg-[#0f8054] ${sales}`} title={`${day} sales`} />
              <span className={`w-[42%] rounded-t-sm bg-[#b8d7c6] ${purchases}`} title={`${day} purchases`} />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex justify-around pl-1 text-[8px] text-[#96a29d]">{salesBars.map(({ day }) => <span key={day}>{day}</span>)}</div>
    </section>
  )
}

function MedicineTable({
  medicines,
  compact = false,
}: {
  medicines: Medicine[]
  compact?: boolean
}) {
  const rows = compact ? medicines.slice(0, 5) : medicines
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[690px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#e8eeeb] text-[9px] font-semibold uppercase tracking-wide text-[#91a099]">
            <th className="px-3 py-3">Medicine</th>
            <th className="px-3 py-3">Category</th>
            <th className="px-3 py-3">Batch</th>
            <th className="px-3 py-3">Expiry</th>
            <th className="px-3 py-3">In stock</th>
            <th className="px-3 py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((medicine) => {
            const critical = medicine.stock <= Math.ceil(medicine.reorderAt / 3)
            const low = medicine.stock <= medicine.reorderAt
            return (
              <tr className="border-b border-[#f0f3f1] last:border-0" key={medicine.batch}>
                <td className="px-3 py-3">
                  <span className="flex items-center gap-2 text-[10px] font-semibold text-[#304139]">
                    <span className={`size-1.5 rounded-full ${critical ? 'bg-[#d3635b]' : low ? 'bg-[#e3a334]' : 'bg-[#39a876]'}`} />
                    {medicine.name}
                  </span>
                </td>
                <td className="px-3 py-3 text-[10px] text-[#77857e]">{medicine.category}</td>
                <td className="px-3 py-3 text-[10px] text-[#77857e]">{medicine.batch}</td>
                <td className={`px-3 py-3 text-[10px] ${critical ? 'font-medium text-[#c45e58]' : 'text-[#77857e]'}`}>{medicine.expiry}</td>
                <td className="px-3 py-3 text-[10px] font-semibold text-[#405149]">{medicine.stock}</td>
                <td className="px-3 py-3">
                  <span className={`rounded-full px-2 py-1 text-[8px] font-medium ${critical ? 'bg-[#fbe9e6] text-[#b95850]' : low ? 'bg-[#fff2d6] text-[#9d7524]' : 'bg-[#e7f5eb] text-[#31855a]'}`}>
                    {critical ? 'Critical' : low ? 'Low stock' : 'In stock'}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {rows.length === 0 && <p className="px-3 py-8 text-center text-xs text-[#81908a]">No medicines match your search.</p>}
    </div>
  )
}

function PharmacyDashboard({ onBack, onLogout, onBilling, onReports }: { onBack: () => void; onLogout?: () => void; onBilling: () => void; onReports: () => void }) {
  const [activePage, setActivePage] = useState<PharmacyPage>('Dashboard')
  const [medicines, setMedicines] = useState(isLocalDemoMode ? initialMedicines : [])
  const [prescriptionRows, setPrescriptionRows] = useState(isLocalDemoMode ? initialPrescriptions : [])
  const [purchaseRows, setPurchaseRows] = useState(isLocalDemoMode ? initialPurchases : [])
  const [salesRows, setSalesRows] = useState(isLocalDemoMode ? salesRecords : [])
  const [supplierRows, setSupplierRows] = useState<Array<{ name: string; contact: string; products: number; lastOrder: string; status: string }>>(isLocalDemoMode ? suppliers : [])
  const [query, setQuery] = useState('')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [selectedPrescription, setSelectedPrescription] = useState('')
  const [settings, setSettings] = useState({
    reorderLevel: '10',
    expiryAlertDays: '30',
    emailAlerts: true,
    requireApproval: false,
  })

  useEffect(() => {
    Promise.all([
      pharmacyService.medicines({ limit: 100 }),
      pharmacyService.prescriptions({ limit: 100 }),
      pharmacyService.purchases({ limit: 100 }),
      pharmacyService.sales({ limit: 100 }),
      pharmacyService.suppliers(),
    ]).then(([medicineRows, prescriptionResults, purchaseResults, salesResults, supplierResults]) => {
      setMedicines(medicineRows.map(mapMedicine))
      setPrescriptionRows(prescriptionResults.map(mapPrescription))
      setPurchaseRows(purchaseResults.map((order) => ({
        id: String(order.orderNumber ?? order.id),
        supplier: String(order.supplierName ?? 'Supplier'),
        items: Number(order.itemCount ?? 0),
        amount: `Rs ${Number(order.totalAmount ?? 0).toLocaleString()}`,
        expected: order.expectedAt ? new Date(String(order.expectedAt)).toLocaleDateString() : '—',
        status: String(order.status ?? 'pending').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
      })))
      setSalesRows(salesResults.map((sale) => ({
        id: String(sale.saleNumber ?? sale.id),
        customer: String(sale.customerName ?? (`${sale.patientFirstName ?? ''} ${sale.patientLastName ?? ''}`.trim() || 'Walk-in customer')),
        items: Number(sale.itemCount ?? 0),
        total: `Rs ${Number(sale.totalAmount ?? 0).toLocaleString()}`,
        time: sale.soldAt ? new Date(String(sale.soldAt)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
        payment: sale.status === 'completed' ? 'Paid' : 'Pending',
      })))
      setSupplierRows(supplierResults.map((supplier) => ({
        name: String(supplier.name),
        contact: String(supplier.email ?? supplier.phone ?? '—'),
        products: 0,
        lastOrder: '—',
        status: String(supplier.status ?? 'active').replace(/\b\w/g, (letter) => letter.toUpperCase()),
      })))
      if (salesResults.length) {
        setNotice(`${medicineRows.length} medicines and ${prescriptionResults.length} prescriptions loaded from the hospital API.`)
        window.setTimeout(() => setNotice(''), 3500)
      }
    }).catch((error: unknown) => {
      setNotice(error instanceof Error ? error.message : 'Could not load pharmacy data.')
    })
  }, [])

  const filteredMedicines = useMemo(
    () => medicines.filter((medicine) => `${medicine.name} ${medicine.category} ${medicine.batch}`.toLowerCase().includes(query.toLowerCase())),
    [medicines, query],
  )
  async function addMedicine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name')).trim()
    try {
      const saved = await pharmacyService.addMedicine({
        sku: `MED-${Date.now()}`,
        name,
        category: String(formData.get('category')).trim(),
        unit: 'units',
        reorderLevel: Number(formData.get('reorderAt')),
      })
      const stock = Number(formData.get('stock'))
      if (stock > 0) {
        await pharmacyService.receiveStock({
          medicineId: saved.id,
          batchNumber: `B-${Date.now()}`,
          quantity: stock,
          expiresOn: String(formData.get('expiry')),
        })
      }
      const rows = await pharmacyService.medicines({ limit: 100 })
      setMedicines(rows.map(mapMedicine))
      setIsAddOpen(false)
      setNotice(`${name} added to inventory.`)
      window.setTimeout(() => setNotice(''), 3500)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not add medicine.')
    }
  }

  async function dispensePrescription(id: string) {
    const prescription = prescriptionRows.find((row) => row.id === id)
    if (!prescription?.recordId) {
      setNotice('Live prescription data is required before dispensing.')
      return
    }
    try {
      await pharmacyService.dispense(prescription.recordId)
      setPrescriptionRows((current) => current.map((row) => row.id === id ? { ...row, status: 'Dispensed' } : row))
      const currentMedicines = await pharmacyService.medicines({ limit: 100 })
      setMedicines(currentMedicines.map(mapMedicine))
      setSelectedPrescription('')
      setNotice(`${id} dispensed and inventory updated.`)
      window.setTimeout(() => setNotice(''), 3500)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not dispense prescription.')
    }
  }

  function exportInventoryReport() {
    const rows = [
      ['Medicine', 'Category', 'Batch', 'Expiry', 'Stock', 'Reorder level'],
      ...medicines.map(({ name, category, batch, expiry, stock, reorderAt }) => [name, category, batch, expiry, String(stock), String(reorderAt)]),
    ]
    const csv = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const downloadLink = document.createElement('a')
    downloadLink.href = url
    downloadLink.download = 'medistock-inventory-report.csv'
    downloadLink.click()
    URL.revokeObjectURL(url)
  }

  const lowStockCount = medicines.filter((medicine) => medicine.stock <= medicine.reorderAt).length
  const navItems = [
    { label: 'Dashboard' as const, icon: LayoutDashboard },
    { label: 'Inventory' as const, icon: Boxes },
    { label: 'Purchases' as const, icon: ShoppingBasket },
    { label: 'Sales' as const, icon: ShoppingCart },
    { label: 'Suppliers' as const, icon: Store },
    { label: 'Reports' as const, icon: ChartNoAxesCombined },
    { label: 'Settings' as const, icon: Settings },
    { label: 'Prescriptions' as const, icon: ClipboardList },
  ]
  const pageDescriptions: Record<PharmacyPage, string> = {
    Dashboard: 'Monitor stock, prescriptions and daily pharmacy operations.',
    Inventory: 'Manage medicines, batches, stock levels and expiry dates.',
    Purchases: 'Track supplier orders and receive incoming stock.',
    Sales: 'Review daily sales and payment activity.',
    Suppliers: 'Manage supplier details and recent purchase activity.',
    Reports: 'Review inventory performance and export stock reports.',
    Settings: 'Configure stock thresholds and pharmacy alerts.',
    Prescriptions: 'Review and dispense patient prescriptions.',
  }

  return (
    <div className="min-h-screen bg-[#edf2ef] font-sans text-[#20312a]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col bg-[#103a30] px-4 py-5 text-white lg:flex">
        <div className="flex items-center gap-2.5 px-2">
          <span className="grid size-8 place-items-center rounded-lg bg-[#20a46b] text-white"><ShieldCheck size={19} /></span>
          <span className="text-[15px] font-bold tracking-tight">MediStock</span>
        </div>
        <span className="mb-7 mt-1.5 px-2 text-[8px] font-semibold uppercase tracking-[1.2px] text-emerald-100/55">Pharmacy inventory system</span>
        <nav className="flex flex-col gap-1" aria-label="Pharmacy navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              className={`flex h-10 items-center gap-3 rounded-lg px-3 text-left text-xs transition ${activePage === label ? 'bg-[#1d5b49] font-semibold text-white' : 'text-emerald-50/65 hover:bg-white/5 hover:text-white'}`}
              key={label}
              onClick={() => setActivePage(label)}
              aria-current={activePage === label ? 'page' : undefined}
            >
              <Icon size={16} />{label}
              {label === 'Prescriptions' && <span className="ml-auto rounded-full bg-emerald-300/15 px-1.5 py-0.5 text-[8px] text-emerald-100">{prescriptionRows.length}</span>}
            </button>
          ))}
          <button onClick={onBilling} className="flex h-10 items-center gap-3 rounded-lg px-3 text-left text-xs text-emerald-50/65 transition hover:bg-white/5 hover:text-white"><CreditCard size={16} />Billing</button>
          <button onClick={onReports} className="flex h-10 items-center gap-3 rounded-lg px-3 text-left text-xs text-emerald-50/65 transition hover:bg-white/5 hover:text-white"><ChartNoAxesCombined size={16} />Hospital Reports</button>
        </nav>
        <div className="mt-auto border-t border-white/10 pt-4">
          <button onClick={onLogout ?? onBack} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition hover:bg-white/5" aria-label="Sign out pharmacist">
            <span className="grid size-8 place-items-center rounded-full bg-[#28705a] text-[10px] font-semibold">AK</span>
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-[10px] font-semibold">A. Karim</strong>
              <small className="block text-[8px] text-emerald-100/60">Pharmacist · Admin</small>
            </span>
            <ChevronDown size={14} className="text-emerald-100/70" />
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-56">
        <header className="sticky top-0 z-20 flex h-[62px] items-center gap-3 border-b border-[#e2e9e5] bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#e3f3e9] text-[#168451] lg:hidden"><ShieldCheck size={18} /></span>
          <div className="min-w-0">
            <p className="mb-0 text-[11px] font-bold text-[#20312a] lg:hidden">MediStock</p>
            <p className="mb-0 hidden truncate text-[11px] font-semibold text-[#25352f] sm:block">Main Branch <span className="font-normal text-[#9aa49f]">· Oak Town Pharmacy</span></p>
          </div>
          <label className="ml-auto flex h-9 w-[min(100%,260px)] items-center gap-2 rounded-lg border border-[#e5ebe8] bg-[#f7f9f8] px-3 text-[#87948d] focus-within:border-[#84c5a1] focus-within:ring-2 focus-within:ring-[#1c9a62]/10">
            <span className="sr-only">Search medicines and prescriptions</span>
            <input className="min-w-0 flex-1 bg-transparent text-[10px] text-[#34473e] outline-none placeholder:text-[#a0aaa5]" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search medicines..." />
            <Search size={15} />
          </label>
          <button className="relative grid size-9 shrink-0 place-items-center rounded-lg text-[#63746b] transition hover:bg-[#f1f5f3]" aria-label="Notifications">
            <Bell size={17} /><span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#e57855]" />
          </button>
          <button onClick={onBack} className="hidden items-center gap-1.5 rounded-lg border border-[#dce6e0] px-3 py-2 text-[10px] font-medium text-[#496158] transition hover:bg-[#f3f7f4] sm:flex">
            <ArrowLeft size={14} /> Hospital admin
          </button>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-[#dfe8e2] bg-[#f7faf8] px-4 py-2 lg:hidden" aria-label="Pharmacy navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-medium ${activePage === label ? 'bg-[#dff1e6] text-[#14764b]' : 'text-[#6b7b73]'}`} key={label} onClick={() => setActivePage(label)}>
              <Icon size={14} />{label}
            </button>
          ))}
          <button onClick={onBilling} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-medium text-[#6b7b73]"><CreditCard size={14} />Billing</button>
          <button onClick={onReports} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-medium text-[#6b7b73]"><ChartNoAxesCombined size={14} />Hospital Reports</button>
          <button onClick={onBack} className="ml-auto flex shrink-0 items-center gap-1 rounded-lg px-2 py-2 text-[10px] text-[#6b7b73] sm:hidden"><ArrowLeft size={13} /> Admin</button>
        </nav>

        <main className="mx-auto max-w-[1440px] px-4 pb-8 pt-6 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="mb-1.5 block text-[8px] font-bold uppercase tracking-[1.2px] text-[#53816a]">Pharmacy inventory system</span>
              <h1 className="mb-0 text-[22px] font-bold tracking-tight text-[#1d3028] sm:text-[25px]">{activePage === 'Dashboard' ? 'Inventory Overview' : activePage}</h1>
              <p className="mb-0 mt-1 text-[10px] text-[#7d8b84]">{pageDescriptions[activePage]}</p>
            </div>
            <div className="flex items-center gap-2">
              {activePage === 'Inventory' && (
                <button onClick={() => setIsAddOpen(true)} className="flex items-center gap-1.5 rounded-lg bg-[#168451] px-3 py-2.5 text-[10px] font-semibold text-white shadow-sm transition hover:bg-[#116e43]">
                  <Plus size={14} /> Add medicine
                </button>
              )}
              {activePage === 'Prescriptions' && (
                <span className="rounded-lg bg-white px-3 py-2 text-[10px] font-medium text-[#648075] shadow-sm">{prescriptionRows.length} prescriptions today</span>
              )}
            </div>
          </div>

          {activePage === 'Dashboard' && (
            <>
              <section className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Pharmacy inventory summary">
                {[
                  { label: 'Total items', value: '2,480', note: '+48 added this week', icon: Package, style: 'text-[#168451] bg-[#e4f4e9]', trend: <ArrowUpRight size={13} className="text-[#32a873]" /> },
                  { label: 'Low stock', value: String(36 + Math.max(0, lowStockCount - 5)), note: `${lowStockCount} need urgent reorder`, icon: Boxes, style: 'text-[#cb8c25] bg-[#fff4dd]', trend: <ArrowDownRight size={13} className="text-[#d59b35]" /> },
                  { label: 'Expiring soon', value: '12', note: 'Rs 18,400 at risk', icon: CalendarDays, style: 'text-[#c35e52] bg-[#fcebe7]', trend: <CalendarDays size={13} className="text-[#c35e52]" /> },
                  { label: "Today's sales", value: 'Rs 48,250', note: '+12% vs yesterday', icon: ShoppingCart, style: 'text-[#328e67] bg-[#e8f4ec]', trend: <ArrowUpRight size={13} className="text-[#32a873]" /> },
                ].map(({ label, value, note, icon: Icon, style, trend }) => (
                  <article className="flex min-h-[94px] items-start justify-between rounded-xl border border-[#e4ebe7] bg-white p-3.5 shadow-sm sm:p-4" key={label}>
                    <div className="min-w-0">
                      <span className="block text-[9px] font-medium text-[#829089]">{label}</span>
                      <strong className="mt-1 block truncate text-[19px] font-bold leading-tight tracking-tight text-[#263830] sm:text-[21px]">{value}</strong>
                      <span className="mt-1 flex items-center gap-1 text-[8px] text-[#87948e]">{trend}{note}</span>
                    </div>
                    <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${style}`}><Icon size={15} /></span>
                  </article>
                ))}
              </section>

              <section className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.3fr_1fr]">
                <SalesChart />
                <StockCategoryChart />
              </section>

              <section className="overflow-hidden rounded-2xl border border-[#e5ebe8] bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-2 pt-4 sm:px-5">
                  <div>
                    <h2 className="m-0 text-sm font-bold text-[#1b2b26]">Low stock &amp; expiring soon</h2>
                    <p className="mb-0 mt-1 text-[9px] text-[#87948e]">Review items that need attention</p>
                  </div>
                  <button onClick={() => setActivePage('Inventory')} className="text-[9px] font-semibold text-[#168451] hover:text-[#105d3b]">View all {medicines.length} <span aria-hidden="true">→</span></button>
                </div>
                <MedicineTable medicines={filteredMedicines.filter((medicine) => medicine.stock <= medicine.reorderAt)} compact />
              </section>

              <section className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#d7ebe0] bg-[#e7f4eb] px-4 py-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-[#168451]"><Truck size={16} /></span>
                <div className="min-w-0 flex-1">
                  <strong className="block text-[10px] font-semibold text-[#28533e]">Reorder alert</strong>
                  <span className="text-[9px] text-[#63816f]">Amoxicillin 250mg is critically low — only 4 units left.</span>
                </div>
                <button onClick={() => { setNotice('Reorder request prepared for Amoxicillin 250mg.'); window.setTimeout(() => setNotice(''), 3500) }} className="rounded-lg bg-[#168451] px-3 py-2 text-[9px] font-semibold text-white transition hover:bg-[#116e43]">Reorder 200 units</button>
              </section>
            </>
          )}

          {activePage === 'Inventory' && (
            <section className="overflow-hidden rounded-2xl border border-[#e5ebe8] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
                <div>
                  <h2 className="m-0 text-sm font-bold text-[#1b2b26]">Medicine inventory</h2>
                  <p className="mb-0 mt-1 text-[9px] text-[#87948e]">{filteredMedicines.length} medicines shown · stock and batch details</p>
                </div>
                <button onClick={() => setQuery('')} className="rounded-lg border border-[#e2eae5] px-3 py-2 text-[9px] font-medium text-[#557065] hover:bg-[#f6f9f7]">Clear search</button>
              </div>
              <MedicineTable medicines={filteredMedicines} />
            </section>
          )}

          {activePage === 'Purchases' && (
            <section className="overflow-hidden rounded-2xl border border-[#e5ebe8] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
                <div>
                  <h2 className="m-0 text-sm font-bold text-[#1b2b26]">Purchase orders</h2>
                  <p className="mb-0 mt-1 text-[9px] text-[#87948e]">Track supplier deliveries and receive stock into inventory</p>
                </div>
                <span className="rounded-lg bg-[#fff4dd] px-3 py-2 text-[9px] font-medium text-[#a2782a]">{purchaseRows.filter((order) => order.status !== 'Received').length} awaiting delivery</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[690px] border-collapse text-left">
                  <thead><tr className="border-y border-[#e8eeeb] bg-[#fafcfb] text-[9px] font-semibold uppercase tracking-wide text-[#91a099]">
                    <th className="px-4 py-3">Order</th><th className="px-4 py-3">Supplier</th><th className="px-4 py-3">Items</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Expected</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th>
                  </tr></thead>
                  <tbody>{purchaseRows.map((order) => (
                    <tr className="border-b border-[#f0f3f1] last:border-0" key={order.id}>
                      <td className="px-4 py-3 text-[10px] font-semibold text-[#365347]">{order.id}</td>
                      <td className="px-4 py-3 text-[10px] text-[#53665c]">{order.supplier}</td>
                      <td className="px-4 py-3 text-[10px] text-[#66756f]">{order.items} products</td>
                      <td className="px-4 py-3 text-[10px] font-medium text-[#405149]">{order.amount}</td>
                      <td className="px-4 py-3 text-[10px] text-[#66756f]">{order.expected}</td>
                      <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[8px] font-medium ${order.status === 'Received' ? 'bg-[#e7f5eb] text-[#31855a]' : 'bg-[#fff2d6] text-[#9d7524]'}`}>{order.status}</span></td>
                      <td className="px-4 py-3">{order.status !== 'Received' && <button onClick={() => setPurchaseRows((current) => current.map((row) => row.id === order.id ? { ...row, status: 'Received' } : row))} className="rounded-md border border-[#dce9e1] px-2.5 py-1.5 text-[9px] font-medium text-[#168451] hover:bg-[#f0f8f3]">Receive stock</button>}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </section>
          )}

          {activePage === 'Sales' && (
            <section className="overflow-hidden rounded-2xl border border-[#e5ebe8] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
                <div>
                  <h2 className="m-0 text-sm font-bold text-[#1b2b26]">Sales transactions</h2>
                  <p className="mb-0 mt-1 text-[9px] text-[#87948e]">Today&apos;s completed and pending payments</p>
                </div>
                <strong className="text-sm font-bold text-[#168451]">Rs 48,250 <span className="text-[9px] font-normal text-[#81908a]">today</span></strong>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] border-collapse text-left">
                  <thead><tr className="border-y border-[#e8eeeb] bg-[#fafcfb] text-[9px] font-semibold uppercase tracking-wide text-[#91a099]">
                    <th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Items</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Time</th><th className="px-4 py-3">Payment</th>
                  </tr></thead>
                  <tbody>{salesRows.map((sale) => (
                    <tr className="border-b border-[#f0f3f1] last:border-0" key={sale.id}>
                      <td className="px-4 py-3 text-[10px] font-semibold text-[#365347]">{sale.id}</td>
                      <td className="px-4 py-3 text-[10px] text-[#53665c]">{sale.customer}</td>
                      <td className="px-4 py-3 text-[10px] text-[#66756f]">{sale.items}</td>
                      <td className="px-4 py-3 text-[10px] font-semibold text-[#405149]">{sale.total}</td>
                      <td className="px-4 py-3 text-[10px] text-[#66756f]">{sale.time}</td>
                      <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[8px] font-medium ${sale.payment === 'Paid' ? 'bg-[#e7f5eb] text-[#31855a]' : 'bg-[#fff2d6] text-[#9d7524]'}`}>{sale.payment}</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </section>
          )}

          {activePage === 'Suppliers' && (
            <section className="overflow-hidden rounded-2xl border border-[#e5ebe8] bg-white shadow-sm">
              <div className="px-4 py-4 sm:px-5">
                <h2 className="m-0 text-sm font-bold text-[#1b2b26]">Supplier directory</h2>
                <p className="mb-0 mt-1 text-[9px] text-[#87948e]">Supplier contacts and recent order activity</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] border-collapse text-left">
                  <thead><tr className="border-y border-[#e8eeeb] bg-[#fafcfb] text-[9px] font-semibold uppercase tracking-wide text-[#91a099]">
                    <th className="px-4 py-3">Supplier</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Products</th><th className="px-4 py-3">Last order</th><th className="px-4 py-3">Status</th>
                  </tr></thead>
                  <tbody>{supplierRows.map((supplier) => (
                    <tr className="border-b border-[#f0f3f1] last:border-0" key={supplier.name}>
                      <td className="px-4 py-3"><span className="flex items-center gap-2 text-[10px] font-semibold text-[#405149]"><span className="grid size-7 place-items-center rounded-lg bg-[#e8f4ec] text-[#238255]"><Store size={13} /></span>{supplier.name}</span></td>
                      <td className="px-4 py-3 text-[10px] text-[#66756f]">{supplier.contact}</td>
                      <td className="px-4 py-3 text-[10px] text-[#66756f]">{supplier.products}</td>
                      <td className="px-4 py-3 text-[10px] text-[#66756f]">{supplier.lastOrder}</td>
                      <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[8px] font-medium ${supplier.status === 'Active' ? 'bg-[#e7f5eb] text-[#31855a]' : 'bg-[#fff2d6] text-[#9d7524]'}`}>{supplier.status}</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </section>
          )}

          {activePage === 'Reports' && (
            <div className="space-y-4">
              <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                  ['Inventory value', 'Rs 684,250', 'Current stock at cost'],
                  ['Items in stock', medicines.reduce((sum, medicine) => sum + medicine.stock, 0).toLocaleString(), 'Units across tracked batches'],
                  ['Low-stock items', lowStockCount.toString(), 'Need review or reorder'],
                  ['Prescription fills', prescriptionRows.length.toString(), 'Recorded today'],
                ].map(([label, value, note]) => (
                  <article className="rounded-xl border border-[#e4ebe7] bg-white p-4 shadow-sm" key={label}>
                    <span className="text-[9px] font-medium text-[#829089]">{label}</span>
                    <strong className="mt-2 block text-xl font-bold text-[#263830]">{value}</strong>
                    <span className="mt-1 block text-[9px] text-[#87948e]">{note}</span>
                  </article>
                ))}
              </section>
              <section className="rounded-2xl border border-[#e5ebe8] bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="m-0 text-sm font-bold text-[#1b2b26]">Inventory report</h2><p className="mb-0 mt-1 text-[9px] text-[#87948e]">Current batch-level stock summary</p></div>
                  <button onClick={exportInventoryReport} className="flex items-center gap-1.5 rounded-lg border border-[#dce9e1] px-3 py-2 text-[9px] font-semibold text-[#168451] transition hover:bg-[#f0f8f3]"><Download size={13} /> Export CSV</button>
                </div>
                <div className="mt-4"><MedicineTable medicines={filteredMedicines} /></div>
              </section>
            </div>
          )}

          {activePage === 'Settings' && (
            <form onSubmit={(event) => { event.preventDefault(); setNotice('Pharmacy settings saved.'); window.setTimeout(() => setNotice(''), 3500) }} className="max-w-3xl space-y-4">
              <section className="rounded-2xl border border-[#e5ebe8] bg-white p-4 shadow-sm sm:p-5">
                <h2 className="m-0 text-sm font-bold text-[#1b2b26]">Inventory settings</h2>
                <p className="mb-4 mt-1 text-[9px] text-[#87948e]">Set default stock thresholds and expiry reminders.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-[9px] font-medium text-[#62746a]">Default reorder level<input type="number" min="0" value={settings.reorderLevel} onChange={(event) => setSettings((current) => ({ ...current, reorderLevel: event.target.value }))} className="h-10 rounded-lg border border-[#dfe8e2] px-3 text-xs text-[#273a30] outline-none focus:border-[#55a879]" /></label>
                  <label className="grid gap-1.5 text-[9px] font-medium text-[#62746a]">Expiry alert window (days)<input type="number" min="1" value={settings.expiryAlertDays} onChange={(event) => setSettings((current) => ({ ...current, expiryAlertDays: event.target.value }))} className="h-10 rounded-lg border border-[#dfe8e2] px-3 text-xs text-[#273a30] outline-none focus:border-[#55a879]" /></label>
                </div>
              </section>
              <section className="rounded-2xl border border-[#e5ebe8] bg-white p-4 shadow-sm sm:p-5">
                <h2 className="m-0 text-sm font-bold text-[#1b2b26]">Notifications &amp; approvals</h2>
                <p className="mb-4 mt-1 text-[9px] text-[#87948e]">Choose which stock events need your attention.</p>
                <div className="divide-y divide-[#edf1ee]">
                  <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
                    <span><strong className="block text-[10px] font-semibold text-[#405149]">Low stock email alerts</strong><small className="mt-1 block text-[9px] text-[#87948e]">Notify the pharmacy team when stock falls below reorder levels.</small></span>
                    <input type="checkbox" checked={settings.emailAlerts} onChange={(event) => setSettings((current) => ({ ...current, emailAlerts: event.target.checked }))} className="size-4 accent-[#168451]" />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
                    <span><strong className="block text-[10px] font-semibold text-[#405149]">Require approval for adjustments</strong><small className="mt-1 block text-[9px] text-[#87948e]">Require an administrator to approve manual stock changes.</small></span>
                    <input type="checkbox" checked={settings.requireApproval} onChange={(event) => setSettings((current) => ({ ...current, requireApproval: event.target.checked }))} className="size-4 accent-[#168451]" />
                  </label>
                </div>
              </section>
              <button type="submit" className="rounded-lg bg-[#168451] px-4 py-2.5 text-[10px] font-semibold text-white transition hover:bg-[#116e43]">Save settings</button>
            </form>
          )}

          {activePage === 'Prescriptions' && (
            <Prescriptions
              prescriptions={prescriptionRows.map((prescription) => ({
                id: prescription.id,
                patientName: prescription.patient,
                doctorName: prescription.prescriber,
                prescriptionDate: prescription.date,
                medicineCount: prescription.medicineCount ?? 1,
                status: prescription.status,
                medicines: prescription.medicines ?? [`${prescription.medicine} — ${prescription.quantity}`],
              }))}
              onView={setSelectedPrescription}
            />
          )}
        </main>
      </div>

      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10251d]/40 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setIsAddOpen(false) }}>
          <form onSubmit={addMedicine} className="w-full max-w-md rounded-2xl border border-[#e0e9e3] bg-white p-5 shadow-2xl shadow-[#163f2b]/20 sm:p-6">
            <div className="mb-4 flex items-start justify-between">
              <div><h2 className="m-0 text-base font-bold text-[#1d3028]">Add medicine</h2><p className="mb-0 mt-1 text-[10px] text-[#81908a]">Add a new medicine batch to inventory.</p></div>
              <button type="button" onClick={() => setIsAddOpen(false)} className="grid size-8 place-items-center rounded-lg text-[#718078] hover:bg-[#f0f4f1]" aria-label="Close dialog"><X size={17} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="col-span-2 grid gap-1 text-[9px] font-medium text-[#62746a]">Medicine name<input required name="name" className="h-9 rounded-lg border border-[#dfe8e2] px-3 text-xs text-[#273a30] outline-none focus:border-[#55a879]" placeholder="e.g. Amoxicillin 250mg" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#62746a]">Category<input required name="category" className="h-9 rounded-lg border border-[#dfe8e2] px-3 text-xs text-[#273a30] outline-none focus:border-[#55a879]" placeholder="Antibiotic" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#62746a]">Expiry date<input required name="expiry" type="date" className="h-9 rounded-lg border border-[#dfe8e2] px-2 text-[10px] text-[#273a30] outline-none focus:border-[#55a879]" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#62746a]">Starting stock<input required name="stock" type="number" min="0" className="h-9 rounded-lg border border-[#dfe8e2] px-3 text-xs text-[#273a30] outline-none focus:border-[#55a879]" defaultValue="0" /></label>
              <label className="grid gap-1 text-[9px] font-medium text-[#62746a]">Reorder level<input required name="reorderAt" type="number" min="0" className="h-9 rounded-lg border border-[#dfe8e2] px-3 text-xs text-[#273a30] outline-none focus:border-[#55a879]" defaultValue="10" /></label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setIsAddOpen(false)} className="rounded-lg border border-[#dfe8e2] px-4 py-2.5 text-[10px] font-medium text-[#63746b] hover:bg-[#f7f9f8]">Cancel</button>
              <button type="submit" className="flex items-center gap-1.5 rounded-lg bg-[#168451] px-4 py-2.5 text-[10px] font-semibold text-white hover:bg-[#116e43]"><Plus size={13} /> Add to stock</button>
            </div>
          </form>
        </div>
      )}

      {selectedPrescription && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#10251d]/35 p-4 backdrop-blur-sm" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSelectedPrescription('') }}>
          <div className="w-full max-w-sm rounded-2xl border border-[#e0e9e3] bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div><span className="text-[9px] font-semibold uppercase tracking-wide text-[#168451]">Prescription details</span><h2 className="mb-0 mt-1 text-base font-bold text-[#1d3028]">{selectedPrescription}</h2></div>
              <button onClick={() => setSelectedPrescription('')} className="grid size-8 place-items-center rounded-lg text-[#718078] hover:bg-[#f0f4f1]" aria-label="Close details"><X size={17} /></button>
            </div>
            {prescriptionRows.filter((prescription) => prescription.id === selectedPrescription).map((prescription) => (
              <div className="mt-4 space-y-3 text-[10px]" key={prescription.id}>
                <p className="flex justify-between border-b border-[#edf1ee] pb-2"><span className="text-[#81908a]">Patient</span><strong className="text-[#34473e]">{prescription.patient}</strong></p>
                <p className="flex justify-between border-b border-[#edf1ee] pb-2"><span className="text-[#81908a]">Medicine</span><strong className="text-[#34473e]">{prescription.medicine}</strong></p>
                <p className="flex justify-between border-b border-[#edf1ee] pb-2"><span className="text-[#81908a]">Quantity</span><strong className="text-[#34473e]">{prescription.quantity}</strong></p>
                <p className="flex justify-between"><span className="text-[#81908a]">Prescriber</span><strong className="text-[#34473e]">{prescription.prescriber}</strong></p>
                {['Pending', 'Ready'].includes(prescription.status) && <button onClick={() => void dispensePrescription(prescription.id)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#168451] px-3 py-2.5 text-[10px] font-semibold text-white hover:bg-[#116e43]"><Check size={14} /> Dispense prescription</button>}
              </div>
            ))}
          </div>
        </div>
      )}

      {notice && <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-[calc(100vw-40px)] items-center gap-2 rounded-xl bg-[#174b39] px-4 py-3 text-[10px] font-medium text-white shadow-xl shadow-[#133b2d]/20"><Check size={15} />{notice}</div>}
    </div>
  )
}

export default PharmacyDashboard
