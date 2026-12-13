import { useState } from 'react'
import { FileText, Search, Download, Eye } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import CertificateModal from '../../components/activities/CertificateModal.jsx'
import StaffLayout from '../../layouts/StaffLayout.jsx'
import { getActivityById, getDocuments } from '../../services/activityService.js'

export default function StaffDocuments() {
  const docs = getDocuments()
  const [query, setQuery] = useState('')
  const [type, setType] = useState('All')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [selectedActivity, setSelectedActivity] = useState(null)

  const filtered = docs.filter(
    (doc) =>
      `${doc.studentName} ${doc.activityName} ${doc.fileName} ${doc.prn} ${doc.rollNo}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (type === 'All' || doc.type === type) &&
      (!from || doc.uploadedAt >= from) &&
      (!to || doc.uploadedAt <= to)
  )

  function handleView(doc) {
    const fullActivity = getActivityById(doc.activityId) || {
      id: doc.activityId,
      name: doc.activityName,
      student_name: doc.studentName,
      roll_no: doc.rollNo,
      prn: doc.prn,
      category: doc.category,
      level: doc.level,
      certificate: doc.fileName,
      certificate_data: doc.fileUrl,
      status: doc.status,
      date: doc.uploadedAt,
    }
    setSelectedActivity(fullActivity)
  }

  function download(doc) {
    if (doc.fileUrl && doc.fileUrl.startsWith('data:')) {
      const anchor = document.createElement('a')
      anchor.href = doc.fileUrl
      anchor.download = doc.fileName
      anchor.click()
      return
    }
    const blob = new Blob([`${doc.activityName} — ${doc.studentName}`], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = doc.fileName
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function reset() {
    setQuery('')
    setType('All')
    setFrom('')
    setTo('')
  }

  return (
    <StaffLayout title="Documents">
      <main className="space-y-5">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Approved Certificates</h2>

        <div className="grid gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="relative sm:col-span-2">
            <span className="sr-only">Search</span>
            <Search size={16} className="absolute left-3 top-3 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-slate-200 pl-9 pr-3 text-sm outline-none"
            />
          </label>
          <select
            aria-label="File type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-slate-200 px-3 text-sm"
          >
            <option>All</option>
            {[...new Set(docs.map((doc) => doc.type))].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <input
            aria-label="From date"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-slate-200 px-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              aria-label="To date"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-slate-200 px-2 text-sm"
            />
            <Button variant="secondary" onClick={reset} className="shrink-0">Reset</Button>
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  {['Name', 'Activity', 'Document', 'Type', 'Date', 'Status', 'Actions'].map((label) => (
                    <th key={label} className="px-4 py-3">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {filtered.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30">
                    <td className="px-4 py-4 text-sm">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{doc.studentName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{doc.prn || doc.rollNo}</p>
                    </td>
                    <td className="px-4 py-4 text-sm font-semibold text-slate-800 dark:text-slate-200">{doc.activityName}</td>
                    <td className="px-4 py-4 text-sm">
                      <span className="inline-flex items-center gap-1.5 font-medium text-indigo-700 dark:text-indigo-400">
                        <FileText size={16} />{doc.fileName}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs font-semibold"><span className="rounded bg-slate-100 dark:bg-slate-700 px-2 py-0.5">{doc.type}</span></td>
                    <td className="px-4 py-4 text-sm text-slate-500 dark:text-slate-400">{doc.uploadedAt || '—'}</td>
                    <td className="px-4 py-4"><StatusBadge status={doc.status} /></td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2">
                        <Button variant="secondary" onClick={() => handleView(doc)} className="gap-1 text-xs"><Eye size={14} /> View</Button>
                        <Button variant="secondary" onClick={() => download(doc)} className="gap-1 text-xs"><Download size={14} /> Download</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 dark:divide-slate-700 md:hidden">
            {filtered.map((doc) => (
              <article key={doc.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{doc.activityName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{doc.studentName} &bull; {doc.uploadedAt}</p>
                  </div>
                  <StatusBadge status={doc.status} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => handleView(doc)} className="gap-1 text-xs"><Eye size={14} /> View</Button>
                  <Button variant="secondary" onClick={() => download(doc)} className="gap-1 text-xs"><Download size={14} /> Download</Button>
                </div>
              </article>
            ))}
          </div>

          {!filtered.length && (
            <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">No approved certificates.</p>
          )}
        </section>

        <CertificateModal
          open={Boolean(selectedActivity)}
          onClose={() => setSelectedActivity(null)}
          activity={selectedActivity}
        />
      </main>
    </StaffLayout>
  )
}
