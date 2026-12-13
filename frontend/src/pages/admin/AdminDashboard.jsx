import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, BadgeCheck, Clock3, Download, FileBarChart,
  FileSpreadsheet, Printer, UserCog, Users, XCircle
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import AdminLayout from '../../layouts/AdminLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Button from '../../components/ui/Button.jsx'
import RecentActivities from '../../components/activities/RecentActivities.jsx'
import { getAllActivities, getRecentApprovedActivities } from '../../services/activityService.js'
import { getStaff, getStudents } from '../../services/studentService.js'
import { getReportSummary } from '../../services/reportService.js'

const statusColors = ['var(--success)', 'var(--achievement-gold)', 'var(--danger)', '#94a3b8']

const categoryColors = {
  Technical: 'bg-indigo-600',
  Workshop: 'bg-blue-600',
  Sports: 'bg-emerald-600',
  Cultural: 'bg-pink-600',
  Research: 'bg-purple-600',
  'Social Service': 'bg-teal-600',
  Social: 'bg-teal-600',
  Hackathon: 'bg-amber-600',
  Competition: 'bg-orange-600',
  Certification: 'bg-cyan-600',
  Academic: 'bg-violet-600',
  Innovation: 'bg-rose-600',
  Other: 'bg-slate-500',
}

const levels = ['College', 'University', 'State', 'National', 'International']

export default function AdminDashboard() {
  const activities = getAllActivities()
  const students = getStudents()
  const staff = getStaff()
  const [exportModalOpen, setExportModalOpen] = useState(false)
  const [notice, setNotice] = useState('')

  const summary = useMemo(() => getReportSummary(activities), [activities])

  // Category counts and progress bars
  const categoryCounts = summary.categoryCounts
  const maxCategoryCount = Math.max(1, ...Object.values(categoryCounts))

  const statusData = Object.entries(summary.statusCounts)
    .map(([name, value]) => ({ name, value }))
    .filter((item) => item.value)

  const levelData = levels.map((name) => ({
    name,
    value: activities.filter((activity) => activity.level === name).length,
  }))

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
    setNotice('CSV report exported successfully.')
    setExportModalOpen(false)
    window.setTimeout(() => setNotice(''), 4000)
  }

  function exportExcel() {
    const columns = ['Student', 'PRN', 'Department', 'Activity', 'Category', 'Level', 'Date', 'Status']
    const rows = activities.map((a) => [a.student_name, a.student_id, a.department, a.name, a.category, a.level, a.date, a.status])
    const table = [columns, ...rows]
      .map(
        (r, idx) =>
          `<tr style="${idx === 0 ? 'background:#4338ca;color:#fff;font-weight:bold;' : 'border-bottom:1px solid #ddd;'}">${r
            .map((c) => `<td style="padding:6px 10px;">${String(c ?? '')}</td>`)
            .join('')}</tr>`
      )
      .join('')
    download(
      'admin-institutional-activity-report.xls',
      `<html><meta charset="utf-8"><body><h2>Institution Activities Report</h2><table>${table}</table></body></html>`,
      'application/vnd.ms-excel'
    )
    setNotice('Excel report exported successfully.')
    setExportModalOpen(false)
    window.setTimeout(() => setNotice(''), 4000)
  }

  function exportPdf() {
    setExportModalOpen(false)
    setNotice('Opening print dialog. Select "Save as PDF" to save the report.')
    window.print()
    window.setTimeout(() => setNotice(''), 5000)
  }

  return (
    <AdminLayout title="Admin Dashboard">
      <main className="space-y-6">
        {/* Hero */}
        <section className="dashboard-hero flex flex-col justify-between gap-4 p-5 shadow-sm sm:flex-row sm:items-center sm:p-8">
          <div>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-white">
              Admin Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/verification"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5b544] px-4 py-2 text-xs font-black text-[#090b10] hover:bg-[#e5a83b] transition"
            >
              Verification Queue
            </Link>
            <Link
              to="/admin/staff"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/10 transition"
            >
              Manage Staff
            </Link>
          </div>
        </section>

        {notice && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-300">
            {notice}
          </div>
        )}

        {/* Stat Cards */}
        <section aria-label="Institution stats" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          <Card title="Students" value={students.length} Icon={Users} />
          <Card title="Staff" value={staff.length} Icon={UserCog} iconClass="bg-violet-50 text-violet-700" />
          <Card title="Activities" value={activities.length} Icon={Activity} />
          <Card title="Verified" value={summary.statusCounts.Verified || 0} Icon={BadgeCheck} iconClass="bg-emerald-50 text-emerald-700" />
          <Card title="Pending" value={summary.statusCounts.Pending || 0} Icon={Clock3} iconClass="bg-amber-50 text-amber-700" />
          <Card title="Rejected" value={summary.statusCounts.Rejected || 0} Icon={XCircle} iconClass="bg-rose-50 text-rose-700" />
        </section>

        {/* Activities by Category */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800/60">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-700">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Categories</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setExportModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition"
              >
                <Download size={14} />
                Export
              </button>
              <Link
                to="/admin/reports"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Reports <FileBarChart size={14} />
              </Link>
            </div>
          </div>

          {/* Category Progress Bars */}
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(categoryCounts).map(([catName, count]) => {
              const percentage = Math.round((count / (activities.length || 1)) * 100)
              const barWidth = Math.max(10, Math.round((count / maxCategoryCount) * 100))
              const colorClass = categoryColors[catName] || 'bg-indigo-600'

              return (
                <div key={catName} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-700/30">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{catName}</span>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      {count} <span className="text-[11px] font-normal text-slate-400 dark:text-slate-500">({percentage}%)</span>
                    </span>
                  </div>
                  <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-600">
                    <div
                      className={`h-full rounded-full ${colorClass} transition-all duration-500`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Charts Grid: Verification Status & Event Level */}
        <section className="mt-8 grid gap-6 lg:grid-cols-2">
          <Chart title="Verification Status Ratio">
            <ResponsiveContainer width="100%" height="100%">
              {statusData.length > 0 ? (
                <PieChart>
                  <Pie
                    data={statusData.filter((item) => item.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={0}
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
                              ? '#10b981'
                              : item.name === 'Pending'
                              ? '#f59e0b'
                              : item.name === 'Rejected'
                              ? '#f43f5e'
                              : '#64748b'
                          }
                        />
                      ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                  />
                </PieChart>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  No activity records yet
                </div>
              )}
            </ResponsiveContainer>
          </Chart>

          <Chart title="Activities by Event Level">
            <ResponsiveContainer width="100%" height="100%">
              {levelData.some((l) => l.value > 0) ? (
                <BarChart data={levelData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.15)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} stroke="#94a3b8" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="value"
                    name="Activities"
                    fill="#6366f1"
                    maxBarSize={36}
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  No event levels recorded yet
                </div>
              )}
            </ResponsiveContainer>
          </Chart>
        </section>

        {/* Recent Approved Activities */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Approved Activities</h2>
            <Link to="/admin/reports" className="text-xs font-bold text-indigo-700 hover:underline dark:text-indigo-400">
              Reports →
            </Link>
          </div>
          <RecentActivities activities={getRecentApprovedActivities().slice(0, 4)} showStudent showDetails={false} />
        </section>

        {/* Export Report Modal */}
        <Modal
          open={exportModalOpen}
          onClose={() => setExportModalOpen(false)}
          title="Export Report"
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
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center hover:border-indigo-300 transition dark:border-slate-700 dark:bg-slate-800"
            >
              <Download size={20} className="text-indigo-600" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">CSV</span>
            </button>
            <button
              type="button"
              onClick={exportExcel}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center hover:border-emerald-300 transition dark:border-slate-700 dark:bg-slate-800"
            >
              <FileSpreadsheet size={20} className="text-emerald-600" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Excel</span>
            </button>
            <button
              type="button"
              onClick={exportPdf}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center hover:border-violet-300 transition dark:border-slate-700 dark:bg-slate-800"
            >
              <Printer size={20} className="text-violet-600" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">PDF</span>
            </button>
          </div>
        </Modal>
      </main>
    </AdminLayout>
  )
}

function Chart({ title, children }) {
  return (
    <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800/60">
      <h3 className="mb-4 text-sm font-bold text-slate-800 dark:text-slate-200">{title}</h3>
      <div className="h-64 w-full min-w-0">{children}</div>
    </section>
  )
}
