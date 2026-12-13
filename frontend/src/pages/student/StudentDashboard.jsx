import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle, Award, BadgeCheck, ClipboardList, Clock3,
  Download, FileCheck, PlusCircle, Trophy,
} from 'lucide-react'
import CertificateModal from '../../components/activities/CertificateModal.jsx'
import StudentLayout from '../../layouts/StudentLayout.jsx'
import { useAuth } from '../../context/authContextValue.js'
import { getActivitiesForStudent, getRecentApprovedActivitiesForStudent } from '../../services/activityService.js'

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
  const peerApprovedActivities = getRecentApprovedActivitiesForStudent()
  const [selectedCertActivity, setSelectedCertActivity] = useState(null)
  const [alertDismissed, setAlertDismissed] = useState(false)

  const myStats = {
    total: myActivities.length,
    verified: myActivities.filter((a) => a.status === 'Verified').length,
    pending: myActivities.filter((a) => a.status === 'Pending').length,
    rejected: myActivities.filter((a) => a.status === 'Rejected').length,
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
                onClick={() => window.print()}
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

        {/* Approved Certificates */}
        <section className="rounded-2xl border border-slate-200 dark:border-[#202538] bg-white dark:bg-[#111420] p-4 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-[#1f2538]">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Approved Certificates</h2>
            <Link to="/student/all-activities" className="text-xs font-bold text-[#d99a28] dark:text-[#f5b544] hover:underline">
              View All &rarr;
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {peerApprovedActivities.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-[#232940] p-8 text-center text-xs text-slate-400">
                No approved certificates.
              </div>
            ) : (
              peerApprovedActivities.slice(0, 6).map((activity, idx) => (
                <div
                  key={activity.id}
                  className="rounded-xl border border-slate-100 dark:border-[#1c2236] bg-slate-50/60 dark:bg-[#141828] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-[#f5b544]">
                      {idx === 0 ? <Trophy size={16} /> : idx === 1 ? <Award size={16} /> : <FileCheck size={16} />}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">{activity.name}</h3>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {activity.student_name} &bull; {activity.category} &bull; {activity.level} &bull; {formatDate(activity.date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {activity.certificate && (
                      <button
                        type="button"
                        onClick={() => setSelectedCertActivity(activity)}
                        className="rounded-lg bg-slate-200/70 dark:bg-white/10 hover:bg-amber-400 hover:text-black px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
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
              ))
            )}
          </div>
        </section>

        <CertificateModal
          open={Boolean(selectedCertActivity)}
          onClose={() => setSelectedCertActivity(null)}
          activity={selectedCertActivity}
        />
      </main>
    </StudentLayout>
  )
}
