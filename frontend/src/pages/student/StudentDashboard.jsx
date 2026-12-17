import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle, Award, BadgeCheck, ClipboardList, Clock3,
  Download, FileCheck, FileSpreadsheet, PlusCircle, Printer, Search, Trophy, X,
} from 'lucide-react'
import CertificateModal from '../../components/activities/CertificateModal.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Button from '../../components/ui/Button.jsx'
import StudentLayout from '../../layouts/StudentLayout.jsx'
import { useAuth } from '../../context/authContextValue.js'
import { getActivitiesForStudent, getRecentApprovedActivitiesForStudent } from '../../services/activityService.js'
import {
  exportStudentActivitiesCsv,
  exportStudentActivitiesExcel,
  exportStudentActivitiesPdf,
} from '../../utils/studentExport.js'

function formatDate(date) {
  try {
    return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${date}T00:00:00Z`))
  } catch {
    return date
  }
}

export default function StudentDashboard() {
  const { currentUser } = useAuth()
  const studentIds = [
    currentUser?.prn,
    currentUser?.roll_no,
    currentUser?.id,
  ].filter(Boolean)
  const studentName = currentUser?.name ?? 'Student'
  const myActivities = getActivitiesForStudent(studentIds)
  const allApprovedCertificates = getRecentApprovedActivitiesForStudent()

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [level, setLevel] = useState('All')
  const [selectedCertActivity, setSelectedCertActivity] = useState(null)
  const [alertDismissed, setAlertDismissed] = useState(false)
  const [exportModalOpen, setExportModalOpen] = useState(false)
  const [exportNotice, setExportNotice] = useState('')

  const myStats = {
    total: myActivities.length,
    verified: myActivities.filter((a) => a.status === 'Verified').length,
    pending: myActivities.filter((a) => a.status === 'Pending').length,
    rejected: myActivities.filter((a) => a.status === 'Rejected').length,
  }

  const categories = useMemo(
    () => ['All', ...new Set(allApprovedCertificates.map((a) => a.category).filter(Boolean))],
    [allApprovedCertificates]
  )
  const levels = ['All', 'International', 'National', 'State', 'University', 'College']

  const filteredCertificates = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allApprovedCertificates.filter((a) => {
      const matchesSearch =
        !q ||
        `${a.name} ${a.student_name} ${a.organizer} ${a.achievement} ${a.prn}`
          .toLowerCase()
          .includes(q)
      const matchesCat = category === 'All' || a.category === category
      const matchesLvl = level === 'All' || a.level === level
      return matchesSearch && matchesCat && matchesLvl
    })
  }, [allApprovedCertificates, search, category, level])

  function runStudentExport(kind) {
    if (myActivities.length === 0) {
      setExportNotice('No activities found for your account to export.')
      setExportModalOpen(false)
      window.setTimeout(() => setExportNotice(''), 4000)
      return
    }
    if (kind === 'csv') exportStudentActivitiesCsv(currentUser, myActivities)
    else if (kind === 'excel') exportStudentActivitiesExcel(currentUser, myActivities)
    else exportStudentActivitiesPdf(currentUser, myActivities)

    setExportModalOpen(false)
    setExportNotice(
      kind === 'pdf'
        ? `Prepared printable report with your ${myActivities.length} activit${myActivities.length === 1 ? 'y' : 'ies'}.`
        : `Exported your ${myActivities.length} activit${myActivities.length === 1 ? 'y' : 'ies'}.`
    )
    window.setTimeout(() => setExportNotice(''), 4000)
  }

  return (
    <StudentLayout title="Student Dashboard">
      <main className="space-y-6">
        {/* Hero */}
        <section className="dashboard-hero p-5 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white truncate">
                {studentName}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-300 font-mono">
                PRN: {currentUser?.prn || '—'} &bull; {currentUser?.roll_no || '—'} &bull; {currentUser?.year || '2nd Year'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setExportModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition"
              >
                <Download size={14} /> Export
              </button>
              <Link
                to="/student/activity/add"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5b544] hover:bg-[#e5a83b] px-4 py-2 text-xs font-black text-[#090b10] shadow-[0_4px_20px_rgba(245,181,68,0.35)] transition"
              >
                <PlusCircle size={15} /> Add Achievement
              </Link>
            </div>
          </div>
        </section>

        {exportNotice && (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-3.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            {exportNotice}
          </div>
        )}

        {/* Rejection Alert */}
        {!alertDismissed && myStats.rejected > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-800 dark:text-rose-200">
            <div className="flex items-center gap-2.5 font-semibold">
              <AlertTriangle size={16} className="text-rose-500 shrink-0" />
              <span>{myStats.rejected} Rejected</span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/student/activities?status=Rejected"
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                Review
              </Link>
              <button type="button" onClick={() => setAlertDismissed(true)} className="px-1.5 py-1 text-rose-500">
                &times;
              </button>
            </div>
          </div>
        )}

        {/* 4 Stat Cards */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 dark:border-[#202538] bg-white dark:bg-[#111420] p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-extrabold uppercase tracking-widest">Total</span>
              <ClipboardList size={15} />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">{myStats.total}</p>
          </div>

          <div className="rounded-2xl border border-amber-400/30 bg-amber-50/40 dark:bg-[#151722] p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-amber-500">
              <span className="text-[10px] font-extrabold uppercase tracking-widest">Verified</span>
              <BadgeCheck size={16} />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#d99a28] dark:text-[#f5b544]">{myStats.verified}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-[#202538] bg-white dark:bg-[#111420] p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-extrabold uppercase tracking-widest">Pending</span>
              <Clock3 size={15} className="text-amber-400" />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">{myStats.pending}</p>
          </div>

          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/40 bg-white dark:bg-[#111420] p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-rose-500">
              <span className="text-[10px] font-extrabold uppercase tracking-widest">Rejected</span>
              <AlertTriangle size={15} />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-rose-500">{myStats.rejected}</p>
          </div>
        </section>

        {/* All Approved Certificates Directly on Dashboard */}
        <section className="rounded-2xl border border-slate-200 dark:border-[#202538] bg-white dark:bg-[#111420] p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Certificates ({filteredCertificates.length})
            </h2>
            {(search || category !== 'All' || level !== 'All') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setCategory('All'); setLevel('All') }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-500 dark:text-slate-300"
              >
                <X size={12} /> Reset
              </button>
            )}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="search"
                placeholder="Search certificates..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141828] pl-9 pr-3 text-sm text-slate-800 dark:text-slate-200 outline-none focus:border-amber-400"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141828] px-3 text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none"
            >
              {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
            </select>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141828] px-3 text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none"
            >
              {levels.map((l) => <option key={l} value={l}>{l === 'All' ? 'All Levels' : l}</option>)}
            </select>
          </div>

          {filteredCertificates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-[#232940] p-8 text-center text-xs text-slate-400">
              No approved certificates.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredCertificates.map((activity, idx) => (
                <div
                  key={activity.id}
                  className="rounded-xl border border-slate-100 dark:border-[#1c2236] bg-slate-50/60 dark:bg-[#141828] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-[#f5b544]">
                      {idx === 0 ? <Trophy size={16} /> : idx === 1 ? <Award size={16} /> : <FileCheck size={16} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{activity.name}</h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        {activity.student_name} &bull; {activity.category} &bull; {activity.level} &bull; {formatDate(activity.date)}
                      </p>
                      {activity.achievement && (
                        <p className="mt-1 text-xs font-medium text-amber-700 dark:text-[#f5b544] truncate">{activity.achievement}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 dark:border-[#1f2538] pt-2.5">
                    {activity.certificate && (
                      <button
                        type="button"
                        onClick={() => setSelectedCertActivity(activity)}
                        className="rounded-lg bg-amber-400/15 hover:bg-amber-400 hover:text-black px-3 py-1.5 text-xs font-bold text-[#d99a28] dark:text-[#f5b544] transition"
                      >
                        Certificate
                      </button>
                    )}
                    <Link
                      to={`/student/activity/${activity.id}`}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <CertificateModal
          open={Boolean(selectedCertActivity)}
          onClose={() => setSelectedCertActivity(null)}
          activity={selectedCertActivity}
        />

        <Modal
          open={exportModalOpen}
          onClose={() => setExportModalOpen(false)}
          title={`Export My Activities (${myActivities.length})`}
          actions={
            <Button variant="secondary" onClick={() => setExportModalOpen(false)}>
              Close
            </Button>
          }
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => runStudentExport('csv')}
              className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-slate-200 dark:border-[#232940] bg-slate-50/70 dark:bg-[#161a29] p-5 text-center hover:border-amber-400 dark:hover:border-[#f5b544] transition"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100/80 dark:bg-amber-400/15 text-[#d99a28] dark:text-[#f5b544]">
                <Download size={19} />
              </span>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">CSV</span>
            </button>
            <button
              type="button"
              onClick={() => runStudentExport('excel')}
              className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-slate-200 dark:border-[#232940] bg-slate-50/70 dark:bg-[#161a29] p-5 text-center hover:border-emerald-400 transition"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100/80 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <FileSpreadsheet size={19} />
              </span>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Excel</span>
            </button>
            <button
              type="button"
              onClick={() => runStudentExport('pdf')}
              className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-slate-200 dark:border-[#232940] bg-slate-50/70 dark:bg-[#161a29] p-5 text-center hover:border-violet-400 transition"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100/80 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400">
                <Printer size={19} />
              </span>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">PDF</span>
            </button>
          </div>
        </Modal>
      </main>
    </StudentLayout>
  )
}
