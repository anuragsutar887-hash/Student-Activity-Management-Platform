import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileBarChart,
  FilePlus2,
  Lock,
  RotateCcw,
  Search,
  Users,
  XCircle,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Card from '../../components/ui/Card.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Button from '../../components/ui/Button.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import CertificateModal from '../../components/activities/CertificateModal.jsx'
import StaffLayout from '../../layouts/StaffLayout.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import {
  canViewCertificate,
  getAllActivities,
  isStaffSubmitted,
  rejectActivity,
  verifyActivity,
} from '../../services/activityService.js'
import { getStudents } from '../../services/studentService.js'
import { useAuth } from '../../context/authContextValue.js'
import {
  addAuditLog,
  getAcademicClassById,
  getClassMemberships,
  getStaffAssignments,
  isStaffAuthorizedForStudent,
} from '../../services/academicService.js'

const PAGE_SIZE = 8

export default function StaffDashboard() {
  const { currentUser } = useAuth()
  const toast = useToast()

  const [activities, setActivities] = useState(() => getAllActivities())
  const students = getStudents()

  // Filters
  const [searchStudent, setSearchStudent] = useState('')
  const [selectedYear, setSelectedYear] = useState('All')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedStatus, setSelectedStatus] = useState('All')
  const [selectedGroup, setSelectedGroup] = useState('All')
  const [page, setPage] = useState(1)

  // Modals
  const [rejectingItem, setRejectingItem] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectionError, setRejectionError] = useState('')
  const [viewingCertActivity, setViewingCertActivity] = useState(null)

  // Staff assigned academic groups (authorization preserved)
  const staffEmail = currentUser?.email || ''
  const myAssignments = useMemo(() => getStaffAssignments({ staffEmail, status: 'Active' }), [staffEmail])
  const myClasses = useMemo(
    () => myAssignments.map((a) => getAcademicClassById(a.class_id)).filter(Boolean),
    [myAssignments]
  )

  const allAssignedPrns = useMemo(() => {
    const prns = new Set()
    myClasses.forEach((c) => {
      getClassMemberships({ classId: c.id, status: 'Active' }).forEach((m) => {
        prns.add(String(m.student_prn || '').toUpperCase())
      })
    })
    return prns
  }, [myClasses])

  // Scoped activities per existing authorization rule
  const scopedActivities = useMemo(() => {
    return activities.filter((item) => {
      if (isStaffSubmitted(item)) {
        return (
          item.status === 'Verified' &&
          (String(item.submitted_by_email || '').toLowerCase() === staffEmail.toLowerCase() ||
            allAssignedPrns.has(String(item.prn || item.student_id || '').toUpperCase()))
        )
      }
      const prn = String(item.prn || item.student_id || '').toUpperCase()
      return allAssignedPrns.has(prn)
    })
  }, [activities, allAssignedPrns, staffEmail])

  const groupEnrolledPrns = useMemo(() => {
    if (selectedGroup === 'All') return null
    const memberships = getClassMemberships({ classId: selectedGroup, status: 'Active' })
    return new Set(memberships.map((m) => m.student_prn.toUpperCase()))
  }, [selectedGroup])

  const availableCategories = useMemo(
    () => ['All', ...[...new Set(scopedActivities.map((a) => a.category).filter(Boolean))].sort()],
    [scopedActivities]
  )

  // Counts
  const pendingCount = scopedActivities.filter((a) => a.status === 'Pending').length
  const verifiedCount = scopedActivities.filter((a) => a.status === 'Verified').length
  const rejectedCount = scopedActivities.filter((a) => a.status === 'Rejected').length
  const totalSubmissions = scopedActivities.length

  // Filtered table rows
  const filteredActivities = useMemo(() => {
    const q = searchStudent.trim().toLowerCase()
    return scopedActivities
      .filter((item) => {
        const student = students.find((s) => String(s.id) === String(item.student_id))
        const matchesSearch =
          !q ||
          `${item.student_name} ${item.name} ${item.student_id} ${item.roll_no || ''} ${item.category || ''}`
            .toLowerCase()
            .includes(q)
        const matchesYear = selectedYear === 'All' || item.year === selectedYear || student?.year === selectedYear
        const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory
        const matchesStatus = selectedStatus === 'All' || item.status === selectedStatus
        let matchesGroup = true
        if (groupEnrolledPrns) {
          const studentPrn = String(item.student_id || item.prn || student?.prn || student?.default_prn || '').toUpperCase()
          matchesGroup = groupEnrolledPrns.has(studentPrn)
        }
        return matchesSearch && matchesYear && matchesCategory && matchesStatus && matchesGroup
      })
      .sort((a, b) => {
        if (a.status === 'Pending' && b.status !== 'Pending') return -1
        if (b.status === 'Pending' && a.status !== 'Pending') return 1
        return String(b.date || '').localeCompare(String(a.date || ''))
      })
  }, [scopedActivities, searchStudent, selectedYear, selectedCategory, selectedStatus, students, groupEnrolledPrns])

  const totalPages = Math.max(1, Math.ceil(filteredActivities.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginatedActivities = filteredActivities.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  // Charts
  const categoryData = useMemo(() => {
    const counts = scopedActivities.reduce((res, item) => {
      const cat = item.category || 'Other'
      res[cat] = (res[cat] || 0) + 1
      return res
    }, {})
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [scopedActivities])

  const statusData = [
    { name: 'Verified', value: verifiedCount },
    { name: 'Pending', value: pendingCount },
    { name: 'Rejected', value: rejectedCount },
  ]

  // Recent Verification Activity
  const recentVerified = useMemo(
    () =>
      scopedActivities
        .filter((a) => a.status === 'Verified' || a.status === 'Rejected')
        .sort((a, b) => String(b.verified_at || b.rejected_at || b.date || '').localeCompare(String(a.verified_at || a.rejected_at || a.date || '')))
        .slice(0, 5),
    [scopedActivities]
  )

  const reviewerEmail = String(currentUser?.email || '').toLowerCase()
  const reviewerName = String(currentUser?.name || '').toLowerCase()

  function isReviewBlocked(item) {
    if (!item) return false
    const submitterEmail = String(item.submitted_by_email || item.student_email || item.email || '').toLowerCase()
    const submitterName = String(item.student_name || '').toLowerCase()
    const isSelfReview =
      (reviewerEmail && submitterEmail && reviewerEmail === submitterEmail) ||
      (reviewerName && submitterName && reviewerName === submitterName)
    const staffSubmitted = isStaffSubmitted(item)
    const authorized = isStaffAuthorizedForStudent(reviewerEmail, [item.prn, item.roll_no, item.student_id])
    return isSelfReview || staffSubmitted || !authorized
  }

  function handleQuickVerify(activity) {
    if (isReviewBlocked(activity)) {
      toast.warning('Staff members cannot approve their own or staff-submitted activities.')
      return
    }
    const actorName = currentUser?.name || 'Faculty Coordinator'
    const updated = verifyActivity(activity.id, actorName)
    if (updated) {
      addAuditLog({
        actor: currentUser?.email || actorName,
        actorRole: currentUser?.role || 'staff',
        action: 'activity_approved',
        targetType: 'activity',
        targetId: String(activity.id),
        targetLabel: `"${activity.name}" by ${activity.student_name}`,
        details: { decision: 'Verified', quickVerify: true },
      })
      setActivities(getAllActivities())
      toast.success(`"${activity.name}" by ${activity.student_name} verified.`)
    }
  }

  function handleOpenReject(activity) {
    setRejectingItem(activity)
    setRejectionReason('')
    setRejectionError('')
  }

  function handleConfirmReject() {
    if (!rejectionReason.trim()) {
      setRejectionError('Please provide a clear reason so the student can revise and resubmit.')
      return
    }
    if (isReviewBlocked(rejectingItem)) {
      setRejectionError('Cannot review: Staff members cannot review their own or staff-submitted activities.')
      return
    }
    const actorName = currentUser?.name || 'Faculty Coordinator'
    const updated = rejectActivity(rejectingItem.id, rejectionReason.trim(), actorName)
    if (updated) {
      addAuditLog({
        actor: currentUser?.email || actorName,
        actorRole: currentUser?.role || 'staff',
        action: 'activity_rejected',
        targetType: 'activity',
        targetId: String(rejectingItem.id),
        targetLabel: `"${rejectingItem.name}" by ${rejectingItem.student_name}`,
        details: { decision: 'Rejected', reason: rejectionReason.trim() },
      })
      setActivities(getAllActivities())
      toast.info(`"${rejectingItem.name}" marked as rejected with feedback.`)
      setRejectingItem(null)
      setRejectionReason('')
    }
  }

  function resetFilters() {
    setSearchStudent('')
    setSelectedYear('All')
    setSelectedCategory('All')
    setSelectedStatus('All')
    setSelectedGroup('All')
    setPage(1)
  }

  return (
    <StaffLayout title="Staff Dashboard">
      <div className="space-y-6">
        {/* Welcome Banner */}
        <section className="dashboard-hero p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#93C5FD]">
                Faculty Coordinator Portal
              </p>
              <h2 className="mt-1 font-heading text-[24px] sm:text-[28px] font-bold tracking-tight text-white truncate">
                {currentUser?.name || 'Staff Dashboard'}
              </h2>
              <p className="mt-1.5 text-[13px] text-[#CBD5E1]">
                {myClasses.length} Assigned Batch{myClasses.length === 1 ? '' : 'es'} &bull; {allAssignedPrns.size} Authorized Student{allAssignedPrns.size === 1 ? '' : 's'}
                {currentUser?.email ? ` • ${currentUser.email}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to="/staff/groups"
                className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-white/25 bg-white/10 px-4 text-[14px] font-semibold text-white transition hover:bg-white/20"
              >
                <Users size={16} /> My Batches
              </Link>
              <Link
                to="/staff/reports"
                className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-white/25 bg-white/10 px-4 text-[14px] font-semibold text-white transition hover:bg-white/20"
              >
                <FileBarChart size={16} /> Reports
              </Link>
              <Link
                to="/staff/activity/add"
                className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#2563EB] px-4 text-[14px] font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                <FilePlus2 size={16} /> Add Certificate
              </Link>
            </div>
          </div>
        </section>

        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card
            title="Total Assigned Students"
            value={allAssignedPrns.size}
            description={`Across ${myClasses.length} active batch${myClasses.length === 1 ? '' : 'es'}`}
            Icon={Users}
            iconClass="bg-[#EFF6FF] text-[#2563EB]"
          />
          <Card
            title="Pending Approvals"
            value={pendingCount}
            description="Awaiting your verification"
            Icon={Clock3}
            iconClass="bg-[#FFFBEB] text-[#F59E0B]"
          />
          <Card
            title="Approved Activities"
            value={verifiedCount}
            description="Verified student submissions"
            Icon={BadgeCheck}
            iconClass="bg-[#ECFDF5] text-[#0F9D8A]"
          />
          <Card
            title="Rejected Activities"
            value={rejectedCount}
            description="Returned for student revision"
            Icon={XCircle}
            iconClass="bg-[#FEF2F2] text-[#DC2626]"
          />
        </section>

        {/* Verification Table */}
        <section className="saas-table-wrap">
          <div className="border-b border-[#E2E8F0] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-[18px] font-semibold text-[#142B4A]">
                  Verification Queue &amp; Student Activities ({filteredActivities.length})
                </h2>
                <p className="mt-0.5 text-[13px] text-[#64748B]">
                  Showing submissions from your authorized department and academic-year batches.
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                <RotateCcw size={14} /> Reset Filters
              </Button>
            </div>

            {/* Filters */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="relative">
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="search"
                  value={searchStudent}
                  onChange={(e) => {
                    setSearchStudent(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search student or title..."
                  className="saas-input pl-9 pr-3"
                />
              </div>
              <select
                value={selectedGroup}
                onChange={(e) => {
                  setSelectedGroup(e.target.value)
                  setPage(1)
                }}
                className="saas-select"
              >
                <option value="All">All Batches ({myClasses.length})</option>
                {myClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.year_level} - {c.department.replace('Information Technology', 'IT')}
                    {c.division ? ` (${c.division})` : ''}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => {
                  setSelectedYear(e.target.value)
                  setPage(1)
                }}
                className="saas-select"
              >
                <option value="All">All Academic Years</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value)
                  setPage(1)
                }}
                className="saas-select"
              >
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Categories' : c}
                  </option>
                ))}
              </select>
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value)
                  setPage(1)
                }}
                className="saas-select"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Verified">Verified</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="saas-table min-w-[820px]">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Activity Title</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Proof</th>
                  <th>Status</th>
                  <th className="text-right">Review Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedActivities.length > 0 ? (
                  paginatedActivities.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[11px] font-bold text-[#2563EB]">
                            {String(item.student_name || 'S')
                              .split(' ')
                              .map((p) => p[0])
                              .slice(0, 2)
                              .join('')
                              .toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#142B4A]">{item.student_name}</p>
                            <p className="text-[12px] text-[#64748B]">
                              {item.department?.replace('Engineering', 'Engg')} &bull; {item.year}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <p className="max-w-xs font-medium text-[#142B4A]">{item.name}</p>
                        <p className="text-[12px] text-[#64748B]">{item.level}</p>
                      </td>
                      <td className="text-[#64748B]">{item.category}</td>
                      <td className="text-[#64748B] whitespace-nowrap">{item.date}</td>
                      <td>
                        {canViewCertificate(item, currentUser, {
                          inReviewQueue: true,
                          isAuthorizedBatchStaff: isStaffAuthorizedForStudent(reviewerEmail, [
                            item.prn,
                            item.roll_no,
                            item.student_id,
                          ]),
                        }) && item.certificate ? (
                          <button
                            type="button"
                            onClick={() => setViewingCertActivity(item)}
                            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                          >
                            <Award size={14} /> Preview
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#94A3B8]">
                            <Lock size={12} /> {item.status === 'Verified' ? 'Verified' : 'Restricted'}
                          </span>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {item.status === 'Pending' &&
                            (isReviewBlocked(item) ? (
                              <span
                                className="inline-flex items-center rounded-full bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-semibold text-[#B45309]"
                                title="Self-approval or staff submission must be reviewed by admin"
                              >
                                Admin Queue
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleQuickVerify(item)}
                                  className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[#0F9D8A] px-2.5 text-[12px] font-semibold text-white transition hover:bg-[#0d8575] cursor-pointer"
                                >
                                  <CheckCircle2 size={13} /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenReject(item)}
                                  className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[#FEF2F2] px-2.5 text-[12px] font-semibold text-[#DC2626] transition hover:bg-[#FEE2E2] cursor-pointer"
                                >
                                  <XCircle size={13} /> Reject
                                </button>
                              </>
                            ))}
                          <Link
                            to={`/staff/verify/${item.id}`}
                            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 text-[12px] font-semibold text-[#142B4A] transition hover:bg-[#F8FAFC]"
                          >
                            Review <ExternalLink size={12} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8">
                      <EmptyState
                        Icon={Award}
                        title="No matching submissions"
                        description="Adjust your filters or check back when students upload new activities."
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-[#E2E8F0] md:hidden">
            {paginatedActivities.length > 0 ? (
              paginatedActivities.map((item) => (
                <article key={item.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-[#142B4A]">{item.name}</p>
                      <p className="text-[12px] text-[#64748B]">
                        {item.student_name} &bull; {item.category} &bull; {item.date}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {canViewCertificate(item, currentUser, {
                      inReviewQueue: true,
                      isAuthorizedBatchStaff: isStaffAuthorizedForStudent(reviewerEmail, [
                        item.prn,
                        item.roll_no,
                        item.student_id,
                      ]),
                    }) && item.certificate && (
                      <Button variant="secondary" size="sm" onClick={() => setViewingCertActivity(item)}>
                        <Award size={13} className="text-[#2563EB]" /> Proof
                      </Button>
                    )}
                    {item.status === 'Pending' && !isReviewBlocked(item) && (
                      <>
                        <Button variant="success" size="sm" onClick={() => handleQuickVerify(item)}>
                          <CheckCircle2 size={13} /> Approve
                        </Button>
                        <Button variant="dangerOutline" size="sm" onClick={() => handleOpenReject(item)}>
                          <XCircle size={13} /> Reject
                        </Button>
                      </>
                    )}
                    <Link
                      to={`/staff/verify/${item.id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#E2E8F0] px-3 text-xs font-semibold text-[#142B4A]"
                    >
                      Review <ExternalLink size={12} />
                    </Link>
                  </div>
                </article>
              ))
            ) : (
              <div className="p-6">
                <EmptyState Icon={Award} title="No submissions found" description="No records match the current filters." />
              </div>
            )}
          </div>

          {/* Pagination */}
          {filteredActivities.length > PAGE_SIZE && (
            <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3 text-[13px] text-[#64748B]">
              <span>
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredActivities.length)} of{' '}
                {filteredActivities.length}
              </span>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" disabled={currentPage <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <span className="text-[12px] font-semibold text-[#142B4A]">
                  {currentPage} / {totalPages}
                </span>
                <Button variant="secondary" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Analytics & Recent Verification Activity */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="saas-card p-5">
            <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">Activities by Category</h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">Assigned batch breakdown</p>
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
                    <Bar dataKey="count" name="Activities" fill="#2563EB" maxBarSize={32} radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-[10px] border border-dashed border-[#E2E8F0] text-[13px] text-[#94A3B8]">
                  No activity data yet
                </div>
              )}
            </div>
          </div>

          <div className="saas-card p-5">
            <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">Verification Status</h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">Approved, pending &amp; rejected</p>
            <div className="mt-4 h-60 w-full min-w-0">
              {totalSubmissions > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData.filter((item) => item.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {statusData
                        .filter((item) => item.value > 0)
                        .map((item) => (
                          <Cell
                            key={item.name}
                            fill={
                              item.name === 'Verified'
                                ? '#0F9D8A'
                                : item.name === 'Pending'
                                  ? '#F59E0B'
                                  : '#DC2626'
                            }
                          />
                        ))}
                    </Pie>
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
                    <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-[10px] border border-dashed border-[#E2E8F0] text-[13px] text-[#94A3B8]">
                  No submissions yet
                </div>
              )}
            </div>
          </div>

          <div className="saas-card p-5">
            <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">Recent Verifications</h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">Latest reviewed activities</p>
            <div className="mt-4 space-y-3">
              {recentVerified.length === 0 ? (
                <p className="py-10 text-center text-[13px] text-[#94A3B8]">No reviewed records yet.</p>
              ) : (
                recentVerified.map((item) => (
                  <Link
                    key={item.id}
                    to={`/staff/verify/${item.id}`}
                    className="flex items-start justify-between gap-2.5 rounded-[10px] border border-[#E2E8F0] p-3 transition hover:bg-[#F8FAFC]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[#142B4A]">{item.name}</p>
                      <p className="truncate text-[12px] text-[#64748B]">{item.student_name}</p>
                    </div>
                    <StatusBadge status={item.status} showIcon={false} />
                  </Link>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Rejection Modal */}
        <Modal
          open={Boolean(rejectingItem)}
          onClose={() => setRejectingItem(null)}
          title="Reject Activity Submission"
          subtitle={rejectingItem ? `${rejectingItem.name} • ${rejectingItem.student_name}` : ''}
          actions={
            <>
              <Button variant="secondary" onClick={() => setRejectingItem(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleConfirmReject}>
                Confirm Rejection
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <p className="text-[13px] text-[#64748B]">
              The student will see this feedback so they can update details or proof and resubmit.
            </p>
            <div>
              <label htmlFor="reject-reason" className="saas-label">
                Reason / Revision Instructions <span className="text-[#DC2626]">*</span>
              </label>
              <textarea
                id="reject-reason"
                rows={4}
                placeholder="Explain what needs to be corrected..."
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value)
                  setRejectionError('')
                }}
                className="w-full rounded-[8px] border border-[#E2E8F0] bg-white p-3 text-[14px] text-[#142B4A] outline-none placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:ring-3 focus:ring-[#2563EB]/12"
              />
              {rejectionError && (
                <p className="mt-1.5 text-[12px] font-medium text-[#DC2626]">{rejectionError}</p>
              )}
            </div>
          </div>
        </Modal>

        {/* Certificate Preview Modal */}
        <CertificateModal
          open={Boolean(viewingCertActivity)}
          onClose={() => setViewingCertActivity(null)}
          activity={viewingCertActivity}
          allowUnapprovedReview={Boolean(viewingCertActivity && !isReviewBlocked(viewingCertActivity))}
        />
      </div>
    </StaffLayout>
  )
}
