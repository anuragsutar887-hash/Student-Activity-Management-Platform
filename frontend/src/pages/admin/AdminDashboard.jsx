import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  ClipboardCheck,
  Clock3,
  Download,
  FileBarChart,
  FileSpreadsheet,
  GraduationCap,
  Printer,
  ShieldCheck,
  UserCog,
  Users,
  XCircle,
} from 'lucide-react'
import {
  Area,
  AreaChart,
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
import AdminLayout from '../../layouts/AdminLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Button from '../../components/ui/Button.jsx'
import RecentActivities from '../../components/activities/RecentActivities.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { getAllActivities, getRecentApprovedActivities } from '../../services/activityService.js'
import { getStaff, getStudents } from '../../services/studentService.js'
import { getMonthlyActivities, getReportSummary } from '../../services/reportService.js'
import { getAuditLogs } from '../../services/academicService.js'

const levels = ['College', 'University', 'State', 'National', 'International']
const CHART_BLUE_TEAL_SLATE = ['#2563EB', '#0F9D8A', '#142B4A', '#3B82F6', '#64748B', '#94A3B8']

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

export default function AdminDashboard() {
  const toast = useToast()
  const activities = getAllActivities()
  const students = getStudents()
  const staff = getStaff()
  const [exportModalOpen, setExportModalOpen] = useState(false)

  const summary = useMemo(() => getReportSummary(activities), [activities])
  const monthlyData = useMemo(
    () =>
      getMonthlyActivities(activities)
        .slice(-8)
        .map((m) => ({ month: formatMonth(m.month), count: m.count })),
    [activities]
  )
  const auditLogs = useMemo(() => getAuditLogs().slice(0, 6), [])

  const categoryCounts = summary.categoryCounts
  const maxCategoryCount = Math.max(1, ...Object.values(categoryCounts))

  const statusData = Object.entries(summary.statusCounts)
    .map(([name, value]) => ({ name, value }))
    .filter((item) => item.value > 0)

  const departmentData = useMemo(
    () =>
      Object.entries(summary.departmentCounts)
        .map(([name, value]) => ({ name: name.replace('Information Technology', 'IT').replace('Engineering', 'Engg'), value }))
        .sort((a, b) => b.value - a.value),
    [summary.departmentCounts]
  )

  const levelData = levels.map((name) => ({
    name,
    value: activities.filter((activity) => activity.level === name).length,
  }))

  const activeStudentsWithActivities = useMemo(() => {
    const set = new Set(activities.map((a) => String(a.prn || a.student_id || '').toUpperCase()).filter(Boolean))
    return set.size
  }, [activities])

  const participationRate =
    students.length > 0 ? Math.min(100, Math.round((activeStudentsWithActivities / students.length) * 100)) : 0

  function download(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const link = document.createElement('a')
    link.href = url
    link.download = name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportCsv() {
    const columns = ['Student', 'PRN', 'Department', 'Activity', 'Category', 'Level', 'Date', 'Status']
    const rows = activities.map((a) => [a.student_name, a.student_id, a.department, a.name, a.category, a.level, a.date, a.status])
    const csv = [columns, ...rows].map((r) => r.map((c) => `"${String(c ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
    download('admin-institutional-activity-report.csv', csv, 'text/csv;charset=utf-8')
    toast.success('CSV report exported successfully.')
    setExportModalOpen(false)
  }

  function exportExcel() {
    const columns = ['Student', 'PRN', 'Department', 'Activity', 'Category', 'Level', 'Date', 'Status']
    const rows = activities.map((a) => [a.student_name, a.student_id, a.department, a.name, a.category, a.level, a.date, a.status])
    const table = [columns, ...rows]
      .map(
        (r, idx) =>
          `<tr style="${idx === 0 ? 'background:#142B4A;color:#fff;font-weight:bold;' : 'border-bottom:1px solid #E2E8F0;'}">${r
            .map((c) => `<td style="padding:6px 10px;">${String(c ?? '')}</td>`)
            .join('')}</tr>`
      )
      .join('')
    download(
      'admin-institutional-activity-report.xls',
      `<html><meta charset="utf-8"><body><h2>ITVERTEX Activities Report</h2><table>${table}</table></body></html>`,
      'application/vnd.ms-excel'
    )
    toast.success('Excel report exported successfully.')
    setExportModalOpen(false)
  }

  function exportPdf() {
    setExportModalOpen(false)
    toast.info('Opening print dialog. Select "Save as PDF" to export.')
    window.print()
  }

  const quickLinks = [
    { label: 'Students', to: '/admin/students', icon: GraduationCap, desc: `${students.length} registered` },
    { label: 'Staff & Assignments', to: '/admin/staff', icon: UserCog, desc: `${staff.length} staff members` },
    { label: 'Academic Batches', to: '/admin/groups', icon: BookOpen, desc: 'Manage year & division' },
    { label: 'Verification Queue', to: '/admin/verification', icon: ClipboardCheck, desc: `${summary.statusCounts.Pending || 0} pending` },
  ]

  return (
    <AdminLayout title="Admin Dashboard">
      <div className="space-y-6">
        {/* Welcome Banner */}
        <section className="dashboard-hero p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#93C5FD]">
                Administration Console
              </p>
              <h2 className="mt-1 font-heading text-[24px] sm:text-[28px] font-bold tracking-tight text-white">
                Department Overview
              </h2>
              <p className="mt-1.5 text-[13px] text-[#CBD5E1]">
                Monitor student participation, faculty assignments, verification throughput, and institutional reports.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setExportModalOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-white/25 bg-white/10 px-4 text-[14px] font-semibold text-white transition hover:bg-white/20 cursor-pointer"
              >
                <Download size={16} /> Export Report
              </button>
              <Link
                to="/admin/verification"
                className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#2563EB] px-4 text-[14px] font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                <ClipboardCheck size={16} /> Verification Queue
              </Link>
            </div>
          </div>
        </section>

        {/* Primary KPI Cards */}
        <section aria-label="Platform statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card
            title="Total Students"
            value={students.length}
            description={`${participationRate}% active participation`}
            Icon={Users}
            iconClass="bg-[#EFF6FF] text-[#2563EB]"
          />
          <Card
            title="Total Staff"
            value={staff.length}
            description="Faculty coordinators"
            Icon={UserCog}
            iconClass="bg-[#F1F5F9] text-[#142B4A]"
          />
          <Card
            title="Total Activities"
            value={activities.length}
            description={`${summary.statusCounts.Verified || 0} verified • ${summary.statusCounts.Rejected || 0} rejected`}
            Icon={Activity}
            iconClass="bg-[#ECFDF5] text-[#0F9D8A]"
          />
          <Card
            title="Pending Approvals"
            value={summary.statusCounts.Pending || 0}
            description="Awaiting verification"
            Icon={Clock3}
            iconClass="bg-[#FFFBEB] text-[#F59E0B]"
          />
        </section>

        {/* Management Quick Links */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickLinks.map(({ label, to, icon: Icon, desc }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-center justify-between gap-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_rgba(20,43,74,0.05)] transition hover:border-[#2563EB]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#2563EB] transition group-hover:bg-[#2563EB] group-hover:text-white">
                  <Icon size={18} />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-heading text-[14px] font-semibold text-[#142B4A]">{label}</p>
                  <p className="truncate text-[12px] text-[#64748B]">{desc}</p>
                </div>
              </div>
              <ArrowUpRight size={16} className="shrink-0 text-[#94A3B8] group-hover:text-[#2563EB]" />
            </Link>
          ))}
        </section>

        {/* Analytics Row 1: Monthly Submissions & Verification Ratio */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="saas-card p-5 lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">
                  Monthly Activity Submissions
                </h2>
                <p className="text-[12px] text-[#64748B]">Submission volume over recent months</p>
              </div>
              <Link to="/admin/reports" className="text-[12px] font-semibold text-[#2563EB] hover:underline">
                Full Reports
              </Link>
            </div>
            <div className="mt-4 h-64 w-full min-w-0">
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyData} margin={{ top: 10, right: 10, bottom: 4, left: -20 }}>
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
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Submissions"
                      stroke="#2563EB"
                      strokeWidth={2.2}
                      fill="#EFF6FF"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-[10px] border border-dashed border-[#E2E8F0] text-[13px] text-[#94A3B8]">
                  No monthly submission records yet
                </div>
              )}
            </div>
          </div>

          <div className="saas-card p-5">
            <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">
              Verification Status
            </h2>
            <p className="text-[12px] text-[#64748B]">Approved vs pending vs rejected</p>
            <div className="mt-4 h-64 w-full min-w-0">
              {statusData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={54}
                      outerRadius={84}
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {statusData.map((item) => (
                        <Cell
                          key={item.name}
                          fill={
                            item.name === 'Verified'
                              ? '#0F9D8A'
                              : item.name === 'Pending'
                                ? '#F59E0B'
                                : item.name === 'Rejected'
                                  ? '#DC2626'
                                  : '#64748B'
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
                  No activity records yet
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Analytics Row 2: Department & Event Level */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="saas-card p-5">
            <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">
              Department Activity Distribution
            </h2>
            <p className="text-[12px] text-[#64748B]">Submissions across departments</p>
            <div className="mt-4 h-60 w-full min-w-0">
              {departmentData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentData} margin={{ top: 8, right: 10, bottom: 4, left: -20 }}>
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
                    <Bar dataKey="value" name="Activities" maxBarSize={40} radius={[6, 6, 0, 0]} isAnimationActive={false}>
                      {departmentData.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_BLUE_TEAL_SLATE[idx % CHART_BLUE_TEAL_SLATE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-[10px] border border-dashed border-[#E2E8F0] text-[13px] text-[#94A3B8]">
                  No department records yet
                </div>
              )}
            </div>
          </div>

          <div className="saas-card p-5">
            <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">
              Activities by Event Level
            </h2>
            <p className="text-[12px] text-[#64748B]">College to international recognition</p>
            <div className="mt-4 h-60 w-full min-w-0">
              {levelData.some((l) => l.value > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={levelData} margin={{ top: 8, right: 10, bottom: 4, left: -20 }}>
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
                    <Bar dataKey="value" name="Activities" fill="#0F9D8A" maxBarSize={38} radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-[10px] border border-dashed border-[#E2E8F0] text-[13px] text-[#94A3B8]">
                  No event level data yet
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Secondary Metrics + Category Breakdown + Recent Audit Logs */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="saas-card p-5 xl:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">
                  Category Breakdown
                </h2>
                <p className="text-[12px] text-[#64748B]">Share of activities by category</p>
              </div>
              <Link
                to="/admin/reports"
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[12px] font-semibold text-[#142B4A] hover:bg-[#F8FAFC]"
              >
                <FileBarChart size={14} /> Reports
              </Link>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(categoryCounts).length === 0 ? (
                <p className="col-span-full py-6 text-center text-[13px] text-[#94A3B8]">No categories recorded yet.</p>
              ) : (
                Object.entries(categoryCounts).map(([catName, count], idx) => {
                  const percentage = Math.round((count / (activities.length || 1)) * 100)
                  const barWidth = Math.max(8, Math.round((count / maxCategoryCount) * 100))
                  const barColor = CHART_BLUE_TEAL_SLATE[idx % CHART_BLUE_TEAL_SLATE.length]

                  return (
                    <div key={catName} className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-semibold text-[#142B4A]">{catName}</span>
                        <span className="shrink-0 text-[12px] font-semibold text-[#64748B]">
                          {count} ({percentage}%)
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${barWidth}%`, backgroundColor: barColor }}
                        />
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          <div className="saas-card p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-heading text-[16px] font-semibold text-[#142B4A]">
                  Recent Audit Activity
                </h2>
                <p className="text-[12px] text-[#64748B]">Latest platform actions</p>
              </div>
              <Link to="/admin/audit" className="text-[12px] font-semibold text-[#2563EB] hover:underline">
                View All
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {auditLogs.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-[#94A3B8]">No audit events recorded yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-2.5 rounded-[8px] border border-[#E2E8F0] p-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
                      <ShieldCheck size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#142B4A]">
                        {String(log.action || '').replaceAll('_', ' ')}
                      </p>
                      <p className="truncate text-[12px] text-[#64748B]">
                        {log.target_label || log.actor || 'System'}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Quick Status Summary Row */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="saas-card flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#ECFDF5] text-[#0F9D8A]">
                <BadgeCheck size={19} />
              </span>
              <div>
                <p className="text-[12px] font-medium text-[#64748B]">Approved Activities</p>
                <p className="font-heading text-[20px] font-bold text-[#142B4A]">{summary.statusCounts.Verified || 0}</p>
              </div>
            </div>
          </div>
          <div className="saas-card flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#FEF2F2] text-[#DC2626]">
                <XCircle size={19} />
              </span>
              <div>
                <p className="text-[12px] font-medium text-[#64748B]">Rejected Activities</p>
                <p className="font-heading text-[20px] font-bold text-[#142B4A]">{summary.statusCounts.Rejected || 0}</p>
              </div>
            </div>
          </div>
          <div className="saas-card flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#2563EB]">
                <GraduationCap size={19} />
              </span>
              <div>
                <p className="text-[12px] font-medium text-[#64748B]">Participating Students</p>
                <p className="font-heading text-[20px] font-bold text-[#142B4A]">{activeStudentsWithActivities}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Approved Activities */}
        <RecentActivities
          activities={getRecentApprovedActivities().slice(0, 6)}
          title="Recent Approved Activities"
          subtitle="Latest verified student achievements across the department"
          showStudent
          showDetails={false}
        />

        {/* Export Modal */}
        <Modal
          open={exportModalOpen}
          onClose={() => setExportModalOpen(false)}
          title="Export Institutional Report"
          subtitle={`Export all ${activities.length} activity records from the platform.`}
          actions={
            <Button variant="secondary" onClick={() => setExportModalOpen(false)}>
              Close
            </Button>
          }
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={exportCsv}
              className="flex flex-col items-center justify-center gap-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-center transition hover:border-[#2563EB] hover:bg-[#EFF6FF] cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#2563EB]">
                <Download size={19} />
              </span>
              <span className="text-[13px] font-semibold text-[#142B4A]">CSV</span>
            </button>
            <button
              type="button"
              onClick={exportExcel}
              className="flex flex-col items-center justify-center gap-2.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-center transition hover:border-[#0F9D8A] hover:bg-[#ECFDF5] cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#ECFDF5] text-[#0F9D8A]">
                <FileSpreadsheet size={19} />
              </span>
              <span className="text-[13px] font-semibold text-[#142B4A]">Excel</span>
            </button>
            <button
              type="button"
              onClick={exportPdf}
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
    </AdminLayout>
  )
}
