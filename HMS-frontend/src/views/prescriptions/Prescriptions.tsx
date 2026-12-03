import { useMemo, useState } from 'react'
import { FileText, Printer, Search } from 'lucide-react'

export type PrescriptionListItem = {
  id: string
  patientName: string
  doctorName: string
  prescriptionDate: string
  medicineCount: number
  status: string
  medicines: string[]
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

function printPrescription(prescription: PrescriptionListItem) {
  const printWindow = window.open('', '_blank', 'width=640,height=720')
  if (!printWindow) {
    window.alert('Allow pop-ups to print the prescription.')
    return
  }
  const medicines = prescription.medicines.map((medicine) => `<li>${escapeHtml(medicine)}</li>`).join('')
  printWindow.document.write(`<!doctype html><html><head><title>Prescription ${escapeHtml(prescription.id)}</title></head><body><main><h1>Prescription</h1><hr><dl><dt>Prescription ID</dt><dd>${escapeHtml(prescription.id)}</dd><dt>Patient</dt><dd>${escapeHtml(prescription.patientName)}</dd><dt>Doctor</dt><dd>${escapeHtml(prescription.doctorName)}</dd><dt>Date</dt><dd>${escapeHtml(prescription.prescriptionDate)}</dd><dt>Status</dt><dd>${escapeHtml(prescription.status)}</dd></dl><h2>Medicines (${prescription.medicineCount})</h2><ul>${medicines}</ul><hr><p>Please follow the prescribing clinician’s instructions.</p></main><script>window.onload=()=>window.print()</script></body></html>`)
  printWindow.document.close()
}

export function Prescriptions({
  prescriptions,
  onView,
}: {
  prescriptions: PrescriptionListItem[]
  onView: (prescriptionId: string) => void
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')

  const filteredPrescriptions = useMemo(() => prescriptions.filter((prescription) => {
    const matchesText = `${prescription.id} ${prescription.patientName} ${prescription.doctorName}`.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'All statuses' || prescription.status === statusFilter
    return matchesText && matchesStatus
  }), [prescriptions, search, statusFilter])

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e5ebe8] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div>
          <h2 className="m-0 text-sm font-bold text-[#1b2b26]">Prescription list</h2>
          <p className="mb-0 mt-1 text-[9px] text-[#87948e]">View prescription details and print patient copies.</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <label className="flex h-8 min-w-[190px] flex-1 items-center gap-2 rounded-lg border border-[#e3eae5] bg-[#fbfcfb] px-2.5 text-[#84928a] sm:w-56 sm:flex-none">
            <Search size={12} />
            <span className="sr-only">Search prescriptions</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ID, patient, or doctor..." className="min-w-0 flex-1 bg-transparent text-[9px] text-[#34473e] outline-none placeholder:text-[#9aa59f]" />
          </label>
          <select aria-label="Filter prescriptions by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-8 rounded-lg border border-[#e3eae5] bg-white px-2.5 text-[9px] text-[#52645a] outline-none">
            {['All statuses', 'Pending', 'Ready', 'Dispensed'].map((status) => <option key={status}>{status}</option>)}
          </select>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-y border-[#e8eeeb] bg-[#fafcfb] text-[8px] font-semibold uppercase tracking-wide text-[#91a099]">
              <th className="px-4 py-3">Prescription ID</th>
              <th className="px-3 py-3">Patient name</th>
              <th className="px-3 py-3">Doctor name</th>
              <th className="px-3 py-3">Prescription date</th>
              <th className="px-3 py-3 text-center">No. of medicines</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredPrescriptions.map((prescription) => (
              <tr key={prescription.id} className="border-b border-[#f0f3f1] last:border-0 hover:bg-[#fcfdfc]">
                <td className="px-4 py-3 text-[9px] font-semibold text-[#365347]">{prescription.id}</td>
                <td className="px-3 py-3 text-[9px] font-medium text-[#405149]">{prescription.patientName}</td>
                <td className="px-3 py-3 text-[9px] text-[#66756f]">{prescription.doctorName}</td>
                <td className="px-3 py-3 text-[9px] text-[#66756f]">{prescription.prescriptionDate}</td>
                <td className="px-3 py-3 text-center text-[9px] text-[#66756f]">{prescription.medicineCount}</td>
                <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-[8px] font-medium ${prescription.status === 'Pending' ? 'bg-[#fff2d6] text-[#9d7524]' : prescription.status === 'Ready' ? 'bg-[#e6f4eb] text-[#31855a]' : 'bg-[#edf1f3] text-[#65756d]'}`}>{prescription.status}</span></td>
                <td className="px-3 py-3">
                  <div className="flex justify-end gap-1.5">
                    <button onClick={() => onView(prescription.id)} className="flex items-center gap-1 rounded-md border border-[#dce9e1] px-2.5 py-1.5 text-[8px] font-medium text-[#168451] hover:bg-[#f0f8f3]"><FileText size={10} />View</button>
                    <button onClick={() => printPrescription(prescription)} className="flex items-center gap-1 rounded-md bg-[#168451] px-2.5 py-1.5 text-[8px] font-semibold text-white hover:bg-[#116e43]"><Printer size={10} />Print</button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredPrescriptions.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-[10px] text-[#81908a]">No prescriptions match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-[#edf1ee] px-4 py-2.5 text-[8px] text-[#87948e]">
        <span>Showing {filteredPrescriptions.length} of {prescriptions.length} prescriptions</span>
        <span>{prescriptions.length} total</span>
      </div>
    </section>
  )
}