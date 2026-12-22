import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BadgeCheck,
  CalendarDays,
  ClipboardList,
  Clock3,
  Download,
  FileCheck,
  FileSpreadsheet,
  PlusCircle,
  Printer,
  Search,
  Trophy,
  X,
  XCircle,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import CertificateModal from '../../components/activities/CertificateModal.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import StudentLayout from '../../layouts/StudentLayout.jsx'
import { useAuth } from '../../context/authContextValue.js'
import { useToast } from '../../context/ToastContext.jsx'
import { getActivitiesForStudent, getRecentApprovedActivitiesForStudent } from '../../services/activityService.js'
import { getMonthlyActivities } from '../../services/reportService.js'
import {
  exportStudentActivitiesCsv,
  exportStudentActivitiesExcel,
  exportStudentActivitiesPdf,
} from '../../utils/studentExport.js'

function formatDate(date) {
  if (!date) return '—'
  try {
    return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${date}T00:00:00Z`))
  } catch {
    return date
  }
}

function formatMonth(ym) {
  try {
    const [y, m] = ym.split('-')
    return new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit' }).format(
      new Date(Number(y), Number(m) - 1, 1)
    )
  } catch {
    return ym
  }
}

export default function StudentDashboard() {
  const { currentUser } = useAuth()
  const toast = useToast()

  const studentIds = [currentUser?.prn, currentUser?.roll_no, currentUser?.id].filter(Boolean)
  const studentName = currentUser?.name ?? 'Student'
  const prnText = String(currentUser?.prn || '').trim()
  const rollText = String(currentUser?.roll_no || '').trim()
  const distinctRoll = rollText && rollText.toUpperCase() !== prnText.toUpperCase() ? rollText : ''
  const department = currentUser?.department || 'Information Technology'
  const yearLabel = currentUser?.year || 'Academic Year'

  const myActivities = getActivitiesForStudent(studentIds)
  const allApprovedCertificates = getRecentApprovedActivitiesForStudent()

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [level, setLevel] = useState('All')
  const [selectedCertActivity, setSelectedCertActivity] = useState(null)
  const [alertDismissed, setAlertDismissed] = useState(false)
  const [exportModalOpen, setExportModalOpen] = useState(false)

  const myStats = useMemo(
    () => ({
      total: myActivities.length,
      verified: myActivities.filter((a) => a.status === 'Verified').length,
      pending: myActivities.filter((a) => a.status === 'Pending').length,
      rejected: myActivities.filter((a) => a.status === 'Rejected').length,
    }),
    [myActivities]
  )

  const approvalRate = myStats.total > 0 ? Math.round((myStats.verified / myStats.total) * 100) : 0

  // Real analytics from student's own activities
  const categoryData = useMemo(() => {
    const map = {}
    myActivities.forEach((a) => {
      const cat = a.category || 'Other'
      map[cat] = (map[cat] || 0) + 1
    })
    return Object.entries(map)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [myActivities])

  const monthlyData = useMemo(
    () =>
      getMonthlyActivities(myActivities)
        .slice(-6)
        .map((m) => ({ month: formatMonth(m.month), count: m.count })),
    [myActivities]
  )

  const recentMyActivities = useMemo(
    () => [...myActivities].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 5),
    [myActivities]
  )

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
      toast.warning('No activities found for your account to export.')
      setExportModalOpen(false)
      return
    }
    if (kind === 'csv') exportStudentActivitiesCsv(currentUser, myActivities)
    else if (kind === 'excel') exportStudentActivitiesExcel(currentUser, myActivities)
    else exportStudentActivitiesPdf(currentUser, myActivities)

    setExportModalOpen(false)
    toast.success(
      kind === 'pdf'
        ? `Prepared printable report with ${myActivities.length} activit${myActivities.length === 1 ? 'y' : 'ies'}.`
        : `Exported ${myActivities.length} activit${myActivities.length === 1 ? 'y' : 'ies'} successfully.`
    )
  }

  return (
    <StudentLayout title="Student Dashboard">
      <div className="space-y-6">
        {/* Welcome Banner */}
        <section className="dashboard-hero p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#93C5FD]">
                Welcome back
              </p>
              <h2 className="mt-1 font-heading text-[24px] sm:text-[28px] font-bold tracking-tight text-white truncate">
                {studentName}
              </h2>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#CBD5E1]">
                <span>{department}</span>
                <span>&bull;</span>
                <span>{yearLabel}</span>
                {prnText && (
                  <>
                    <span>&bull;</span>
                    <span className="font-mono text-white">PRN: {prnText}</span>
                  </>
                )}
                {distinctRoll && (
                  <>
                    <span>&bull;</span>
                    <span className="font-mono text-white">Roll: {distinctRoll}</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setExportModalOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-white/25 bg-white/10 px-4 text-[14px] font-semibold text-white transition hover:bg-white/20 cursor-pointer"
              >
                <Download size={16} /> Export Records
              </button>
              <Link
                to="/student/activity/add"
                className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#2563EB] px-4 text-[14px] font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                <PlusCircle size={16} /> Upload New Activity
              </Link>
            </div>
          </div>
        </section>

        {/* Rejection Notice Banner */}
        {!alertDismissed && myStats.rejected > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3.5 text-[13px] text-[#991b1b]">
            <div className="flex items-center gap-2.5 font-medium">
              <AlertTriangle size={17} className="shrink-0 text-[#DC2626]" />
              <span>
                You have <strong>{myStats.rejected}</strong> rejected activit{myStats.rejected === 1 ? 'y' : 'ies'} requiring revision.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/student/activities?status=Rejected"
                className="inline-flex h-8 items-center rounded-[6px] bg-[#DC2626] px-3 text-[12px] font-semibold text-white hover:bg-[#b91c1c] transition"
              >
                Review Now
              </Link>
              <button
                type="button"
                onClick={() => setAlertDismissed(true)}
                aria-label="Dismiss alert"
                className="rounded-[6px] p-1 text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}

        {/* KPI Statistics Cards */}
        <section aria-label="Activity summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card
            title="Total Activities"
            value={myStats.total}
            description="All submitted records"
            Icon={ClipboardList}
            iconClass="bg-[#EFF6FF] text-[#2563EB]"
          />
          <Card
            title="Approved Activities"
            value={myStats.verified}
            description={`${approvalRate}% verification rate`}
            Icon={BadgeCheck}
            iconClass="bg-[#ECFDF5] text-[#0F9D8A]"
          />
          <Card
            title="Pending Activities"
            value={myStats.pending}
            description="Awaiting faculty review"
            Icon={Clock3}
            iconClass="bg-[#FFFBEB] text-[#F59E0B]"
          />
          <Card
            title="Rejected Activities"
            value={myStats.rejected}
            description="Requires updates & resubmission"
            Icon={XCircle}
            iconClass="bg-[#FEF2F2] text-[#DC2626]"
          />
        </section>

        {/* Quick Actions + Achievement Progress */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Quick Actions */}
          <div className="saas-card p-5 space-y-3">
            <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">Quick Actions</h2>
            <div className="space-y-2.5">
              <Link
                to="/student/activity/add"
                className="flex items-center justify-between rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[13px] font-semibold text-[#142B4A] transition hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <PlusCircle size={17} className="text-[#2563EB]" />
                  Upload New Activity
                </span>
                <ArrowUpRight size={15} />
              </Link>
              <Link
                to="/student/activities"
                className="flex items-center justify-between rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[13px] font-semibold text-[#142B4A] transition hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <ClipboardList size={17} className="text-[#0F9D8A]" />
                  View My Activities
                </span>
                <ArrowUpRight size={15} />
              </Link>
              <a
                href="#verified-achievements"
                className="flex items-center justify-between rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[13px] font-semibold text-[#142B4A] transition hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Award size={17} className="text-[#F59E0B]" />
                  View Achievements
                </span>
                <ArrowUpRight size={15} />
              </a>
            </div>
          </div>

          {/* Achievement Progress Summary */}
          <div className="saas-card p-5 lg:col-span-2 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">
                  Achievement Progress
                </h2>
                <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[12px] font-semibold text-[#0F9D8A]">
                  {approvalRate}% Verified
                </span>
              </div>
              <p className="mt-1 text-[13px] text-[#64748B]">
                Status breakdown across your submitted academic and co-curricular records.
              </p>

              <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                <div className="flex h-full w-full">
                  <div
                    className="h-full bg-[#0F9D8A] transition-all duration-300"
                    style={{ width: `${myStats.total ? (myStats.verified / myStats.total) * 100 : 0}%` }}
                  />
                  <div
                    className="h-full bg-[#F59E0B] transition-all duration-300"
                    style={{ width: `${myStats.total ? (myStats.pending / myStats.total) * 100 : 0}%` }}
                  />
                  <div
                    className="h-full bg-[#DC2626] transition-all duration-300"
                    style={{ width: `${myStats.total ? (myStats.rejected / myStats.total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[#E2E8F0] pt-4">
              <div>
                <p className="text-[12px] font-medium text-[#64748B]">Verified</p>
                <p className="mt-1 font-heading text-[20px] font-bold text-[#0F9D8A]">{myStats.verified}</p>
              </div>
              <div>
                <p className="text-[12px] font-medium text-[#64748B]">Pending</p>
                <p className="mt-1 font-heading text-[20px] font-bold text-[#B45309]">{myStats.pending}</p>
              </div>
              <div>
                <p className="text-[12px] font-medium text-[#64748B]">Categories</p>
                <p className="mt-1 font-heading text-[20px] font-bold text-[#142B4A]">{categoryData.length}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Activity Analytics Charts */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="saas-card p-5">
            <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">
              Activities by Category
            </h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">Distribution of your submissions</p>
            <div className="mt-4 h-60 w-full min-w-0">
              {categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} margin={{ top: 8, right: 8, bottom: 4, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        boxShadow: '0 8px 24px rgba(20,43,74,0.10)',
                        fontSize: '12px',
                        color: '#142B4A',
                      }}
                    />
                    <Bar dataKey="count" name="Activities" fill="#2563EB" maxBarSize={36} radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-[10px] border border-dashed border-[#E2E8F0] text-[13px] text-[#94A3B8]">
                  Submit an activity to view category analytics
                </div>
              )}
            </div>
          </div>

          <div className="saas-card p-5">
            <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">
              Monthly Submissions
            </h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">Recent submission timeline</p>
            <div className="mt-4 h-60 w-full min-w-0">
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} margin={{ top: 8, right: 8, bottom: 4, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        boxShadow: '0 8px 24px rgba(20,43,74,0.10)',
                        fontSize: '12px',
                        color: '#142B4A',
                      }}
                    />
                    <Bar dataKey="count" name="Submissions" fill="#0F9D8A" maxBarSize={36} radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-[10px] border border-dashed border-[#E2E8F0] text-[13px] text-[#94A3B8]">
                  No monthly submission data yet
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Recent Activities Table */}
        <section className="saas-table-wrap">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
            <div>
              <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">
                Recent Activity Submissions
              </h2>
              <p className="text-[12px] text-[#64748B]">Your latest submitted activities and verification status</p>
            </div>
            <Link
              to="/student/activities"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
            >
              View All <ArrowUpRight size={15} />
            </Link>
          </div>

          {recentMyActivities.length === 0 ? (
            <div className="p-6">
              <EmptyState
                Icon={ClipboardList}
                title="No activities submitted yet"
                description="Start building your verified academic profile by uploading your first activity."
                action={
                  <Link
                    to="/student/activity/add"
                    className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#2563EB] px-4 text-[14px] font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    <PlusCircle size={16} /> Upload Activity
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="saas-table min-w-[680px]">
                <thead>
                  <tr>
                    <th>Activity Title</th>
                    <th>Category</th>
                    <th>Level</th>
                    <th>Submission Date</th>
                    <th>Status</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentMyActivities.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <p className="font-semibold text-[#142B4A]">{item.name}</p>
                        {item.organizer && (
                          <p className="text-[12px] text-[#64748B]">{item.organizer}</p>
                        )}
                      </td>
                      <td className="text-[#64748B]">{item.category}</td>
                      <td>
                        <span className="inline-flex rounded-[6px] bg-[#F1F5F9] px-2 py-0.5 text-[12px] font-medium text-[#475569]">
                          {item.level}
                        </span>
                      </td>
                      <td className="text-[#64748B] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={14} className="text-[#94A3B8]" />
                          {formatDate(item.date)}
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="text-right">
                        <Link
                          to={`/student/activity/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-[13px] font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF]"
                        >
                          View <ArrowUpRight size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Verified Certificates & Achievements Highlights */}
        <section id="verified-achievements" className="saas-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-[18px] font-semibold text-[#142B4A]">
                Verified Achievements ({filteredCertificates.length})
              </h2>
              <p className="mt-0.5 text-[13px] text-[#64748B]">
                Browse approved certificates and department achievement highlights.
              </p>
            </div>
            {(search || category !== 'All' || level !== 'All') && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('')
                  setCategory('All')
                  setLevel('All')
                }}
              >
                <X size={13} /> Clear Filters
              </Button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="search"
                placeholder="Search certificates, students, organizers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="saas-input pl-9 pr-3"
              />
            </div>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="saas-select">
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>
            <select value={level} onChange={(e) => setLevel(e.target.value)} className="saas-select">
              {levels.map((l) => (
                <option key={l} value={l}>
                  {l === 'All' ? 'All Levels' : l}
                </option>
              ))}
            </select>
          </div>

          {filteredCertificates.length === 0 ? (
            <EmptyState
              Icon={Award}
              title="No matching certificates"
              description="Try adjusting your search or filter selections."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredCertificates.map((activity, idx) => (
                <article
                  key={activity.id}
                  className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 transition hover:border-[#CBD5E1] hover:shadow-[0_4px_16px_rgba(20,43,74,0.06)]"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${
                        idx === 0
                          ? 'bg-[#EFF6FF] text-[#2563EB]'
                          : idx === 1
                            ? 'bg-[#ECFDF5] text-[#0F9D8A]'
                            : 'bg-[#F1F5F9] text-[#64748B]'
                      }`}
                    >
                      {idx === 0 ? <Trophy size={18} /> : idx === 1 ? <Award size={18} /> : <FileCheck size={18} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-heading text-[15px] font-semibold text-[#142B4A]">
                        {activity.name}
                      </h3>
                      <p className="mt-0.5 truncate text-[12px] text-[#64748B]">
                        {activity.student_name} &bull; {activity.category} &bull; {activity.level} &bull; {formatDate(activity.date)}
                      </p>
                      {activity.achievement && (
                        <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F9D8A]">
                          {activity.achievement}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E2E8F0] pt-3">
                    {activity.certificate && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedCertActivity(activity)}
                      >
                        <Award size={14} className="text-[#2563EB]" /> Certificate
                      </Button>
                    )}
                    <Link
                      to={`/student/activity/${activity.id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-[#EFF6FF] px-3 text-xs font-semibold text-[#2563EB] transition hover:bg-[#DBEAFE]"
                    >
                      Details <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </article>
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
          title="Export Activity Records"
          subtitle={`Download your ${myActivities.length} recorded activit${myActivities.length === 1 ? 'y' : 'ies'} in your preferred format.`}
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
              className="flex flex-col items-center justify-center gap-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-center transition hover:border-[#2563EB] hover:bg-[#EFF6FF] cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#2563EB]">
                <Download size={19} />
              </span>
              <span className="text-[13px] font-semibold text-[#142B4A]">CSV</span>
            </button>
            <button
              type="button"
              onClick={() => runStudentExport('excel')}
              className="flex flex-col items-center justify-center gap-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-center transition hover:border-[#0F9D8A] hover:bg-[#ECFDF5] cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#ECFDF5] text-[#0F9D8A]">
                <FileSpreadsheet size={19} />
              </span>
              <span className="text-[13px] font-semibold text-[#142B4A]">Excel</span>
            </button>
            <button
              type="button"
              onClick={() => runStudentExport('pdf')}
              className="flex flex-col items-center justify-center gap-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-center transition hover:border-[#142B4A] hover:bg-[#F1F5F9] cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#F1F5F9] text-[#142B4A]">
                <Printer size={19} />
              </span>
              <span className="text-[13px] font-semibold text-[#142B4A]">PDF</span>
            </button>
          </div>
        </Modal>
      </div>
    </StudentLayout>
  )
}
