import { useMemo, useState } from 'react'
import { Activity, Clock3, BadgeCheck } from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Button from '../../components/ui/Button.jsx'
import Modal from '../../components/ui/Modal.jsx'
import ActivityBrowser from '../../components/activities/ActivityBrowser.jsx'
import { useAuth } from '../../context/authContextValue.js'
import { addAuditLog } from '../../services/academicService.js'
import { deleteActivity, getAllActivities, isStaffSubmitted } from '../../services/activityService.js'

export default function AdminActivityList({ mode = 'all' }) {
  const { currentUser } = useAuth()
  const [all, setAll] = useState(() => getAllActivities())
  const [sourceFilter, setSourceFilter] = useState('all') // 'all' | 'staff' | 'student'
  const [deleteTarget, setDeleteTarget] = useState(null)

  const activities = useMemo(() => {
    const base = mode === 'verification'
      ? all.filter((a) => a.status === 'Pending')
      : all.filter((a) => a.status !== 'Draft')
    if (sourceFilter === 'staff') return base.filter((a) => isStaffSubmitted(a))
    if (sourceFilter === 'student') return base.filter((a) => !isStaffSubmitted(a))
    return base
  }, [all, mode, sourceFilter])

  const title = mode === 'verification' ? 'Verification & Staff Certificate Approvals' : 'All Activities'
  const linkPath = mode === 'verification' ? '/admin/verification' : '/admin/activities'
  const rejected = all.filter((a) => a.status === 'Rejected').length
  const verified = all.filter((a) => a.status === 'Verified').length
  const pendingStaffCount = all.filter((a) => a.status === 'Pending' && isStaffSubmitted(a)).length
  const reviewed = all
    .filter((a) => a.verified_at && a.submitted_at)
    .map((a) => Math.max(0, (new Date(a.verified_at) - new Date(a.submitted_at)) / 86400000))
  const average = reviewed.length
    ? `${(reviewed.reduce((sum, n) => sum + n, 0) / reviewed.length).toFixed(1)} days`
    : '—'

  function confirmDelete() {
    if (!deleteTarget) return
    deleteActivity(deleteTarget.id)
    addAuditLog({
      actor: currentUser?.email || 'admin@itvertex.edu',
      actorRole: 'admin',
      action: 'certificate_deleted',
      targetType: 'activity',
      targetId: String(deleteTarget.id),
      targetLabel: `"${deleteTarget.name}" by ${deleteTarget.student_name}`,
    })
    setAll(getAllActivities())
    setDeleteTarget(null)
  }

  return (
    <AdminLayout title={title}>
      <main>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-400">Administration</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{title}</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Approve staff-submitted certificates, oversee records, or delete any certificate directly.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All Submissions' },
              { id: 'staff', label: `Staff Added (${pendingStaffCount} pending)` },
              { id: 'student', label: 'Student Added' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceFilter(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  sourceFilter === tab.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card
            title={mode === 'verification' ? 'Pending Approvals' : 'Visible records'}
            value={mode === 'verification' ? all.filter((a) => a.status === 'Pending').length : activities.length}
            description={`${pendingStaffCount} staff-submitted pending`}
            Icon={mode === 'verification' ? Clock3 : Activity}
            iconClass="bg-indigo-50 text-indigo-700"
          />
          <Card title="Verified" value={verified} description="Approved certificates" Icon={BadgeCheck} iconClass="bg-emerald-50 text-emerald-700" />
          <Card title="Rejected" value={rejected} description="Returned with feedback" Icon={Activity} iconClass="bg-rose-50 text-rose-700" />
          <Card title="Average review time" value={average} description="Based on records with dates" Icon={Clock3} />
        </div>

        <ActivityBrowser
          activities={activities}
          title={title}
          basePath={linkPath}
          showReason={mode === 'verification'}
          reviewActions={mode === 'verification'}
          onDelete={setDeleteTarget}
        />

        <Modal
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          title="Delete Certificate / Activity?"
          actions={
            <>
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="danger" onClick={confirmDelete}>Delete Permanently</Button>
            </>
          }
        >
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Permanently delete <strong>{deleteTarget?.name}</strong> ({deleteTarget?.student_name}) from the portal?
          </p>
        </Modal>
      </main>
    </AdminLayout>
  )
}
