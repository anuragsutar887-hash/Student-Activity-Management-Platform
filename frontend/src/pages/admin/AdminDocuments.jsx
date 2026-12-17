import { useMemo, useState } from 'react'
import { FileText, Search, Download, Eye, Trash2 } from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Button from '../../components/ui/Button.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import { useAuth } from '../../context/authContextValue.js'
import { addAuditLog } from '../../services/academicService.js'
import { deleteActivity, getDocuments } from '../../services/activityService.js'

export default function AdminDocuments() {
  const { currentUser } = useAuth()
  const [query, setQuery] = useState('')
  const [docs, setDocs] = useState(() => getDocuments())
  const [type, setType] = useState('All')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [selected, setSelected] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const visible = useMemo(
    () =>
      docs.filter(
        (d) =>
          `${d.studentName} ${d.activityName} ${d.fileName}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (type === 'All' || d.type === type) &&
          (!from || d.uploadedAt >= from) &&
          (!to || d.uploadedAt <= to)
      ),
    [docs, query, type, from, to]
  )

  function download(doc) {
    if (doc.fileUrl && doc.fileUrl.startsWith('data:')) {
      const a = document.createElement('a')
      a.href = doc.fileUrl
      a.download = doc.fileName
      a.click()
      return
    }
    const blob = new Blob([`${doc.activityName}`], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = doc.fileName
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <AdminLayout title="Documents">
      <main className="space-y-5">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Approved Certificates</h2>

        <section className="grid gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-4 sm:grid-cols-2 lg:grid-cols-5">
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
            aria-label="Document type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-slate-200 px-3 text-sm"
          >
            <option>All</option>
            {[...new Set(docs.map((d) => d.type))].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <input
            aria-label="From date"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-slate-200 px-2 text-sm"
          />
          <input
            aria-label="To date"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-slate-200 px-2 text-sm"
          />
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  {['Name', 'Activity', 'File', 'Type', 'Date', 'Status', 'Actions'].map((x) => (
                    <th key={x} className="px-4 py-3">{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {visible.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30">
                    <td className="px-4 py-4 text-sm">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{d.studentName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{d.prn || d.rollNo}</p>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-800 dark:text-slate-200">{d.activityName}</td>
                    <td className="px-4 py-4 text-sm">
                      <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <FileText size={16} />{d.fileName}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400">{d.type}</td>
                    <td className="px-4 py-4 text-sm text-slate-500 dark:text-slate-400">{d.uploadedAt}</td>
                    <td className="px-4 py-4"><StatusBadge status={d.status} /></td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2">
                        <Button variant="secondary" onClick={() => setSelected(d)}><Eye size={15} /> View</Button>
                        <Button variant="secondary" onClick={() => download(d)}><Download size={15} /> Download</Button>
                        <Button variant="danger" onClick={() => setConfirm(d)} aria-label="Delete"><Trash2 size={15} /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 dark:divide-slate-700 md:hidden">
            {visible.map((d) => (
              <article key={d.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{d.activityName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{d.studentName} &bull; {d.uploadedAt}</p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => setSelected(d)} className="text-xs"><Eye size={14} /> View</Button>
                  <Button variant="secondary" onClick={() => download(d)} className="text-xs"><Download size={14} /> Download</Button>
                  <Button variant="danger" onClick={() => setConfirm(d)} className="text-xs"><Trash2 size={14} /></Button>
                </div>
              </article>
            ))}
          </div>

          {!visible.length && (
            <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">No approved certificates.</p>
          )}
        </section>

        <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Preview">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-5 text-center">
            <FileText className="mx-auto text-indigo-600" size={32} />
            <p className="mt-3 font-semibold text-slate-900 dark:text-slate-100">{selected?.fileName}</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{selected?.studentName} · {selected?.activityName}</p>
            {selected?.fileUrl && selected.fileUrl.startsWith('data:image/') && (
              <img src={selected.fileUrl} alt="Certificate preview" className="mt-4 mx-auto max-h-80 rounded-lg border border-slate-200 dark:border-slate-700" />
            )}
          </div>
        </Modal>

        <Modal
          open={Boolean(confirm)}
          onClose={() => setConfirm(null)}
          title="Delete Certificate?"
          actions={
            <>
              <Button variant="secondary" onClick={() => setConfirm(null)}>Cancel</Button>
              <Button
                variant="danger"
                onClick={() => {
                  if (confirm?.activityId) {
                    deleteActivity(confirm.activityId)
                    addAuditLog({
                      actor: currentUser?.email || 'admin@itvertex.edu',
                      actorRole: 'admin',
                      action: 'certificate_deleted',
                      targetType: 'activity',
                      targetId: String(confirm.activityId),
                      targetLabel: `${confirm.fileName} (${confirm.activityName})`,
                    })
                  }
                  setDocs(getDocuments())
                  setConfirm(null)
                }}
              >
                Delete
              </Button>
            </>
          }
        >
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Delete <strong>{confirm?.fileName}</strong>?
          </p>
        </Modal>
      </main>
    </AdminLayout>
  )
}
