import { useMemo } from 'react'
import { BadgeCheck, Clock3, XCircle } from 'lucide-react'
import Card from '../../components/ui/Card.jsx'
import ActivityBrowser from '../../components/activities/ActivityBrowser.jsx'
import StaffLayout from '../../layouts/StaffLayout.jsx'
import { useAuth } from '../../context/authContextValue.js'
import { getAllActivities, isStaffSubmitted } from '../../services/activityService.js'
import { getStudentsForStaff } from '../../services/academicService.js'

export default function StaffActivityList({ status }) {
  const { currentUser } = useAuth()
  const staffEmail = currentUser?.email || ''

  const authorizedPrns = useMemo(
    () => new Set(getStudentsForStaff(staffEmail).map((m) => String(m.student_prn || '').toUpperCase())),
    [staffEmail]
  )

  const all = getAllActivities().filter((a) => {
    if (isStaffSubmitted(a)) return false
    const prn = String(a.prn || a.student_id || '').toUpperCase()
    return authorizedPrns.has(prn)
  })

  const activities = useMemo(
    () => all.filter((item) => (status === 'All' ? item.status !== 'Draft' : item.status === status)),
    [all, status]
  )
  const title = status === 'All' ? 'Pending Verification' : `${status} Activities`
  const Icon = status === 'Verified' ? BadgeCheck : status === 'Rejected' ? XCircle : Clock3
  const mostCommon = (key) =>
    Object.entries(activities.reduce((counts, item) => ({ ...counts, [item[key]]: (counts[item[key]] || 0) + 1 }), {}))
      .sort((a, b) => b[1] - a[1])[0]?.[0] || '—'

  return (
    <StaffLayout title={title}>
      <main>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{title}</h2>
        </div>
        <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Card title={status === 'All' ? 'Pending' : status} value={activities.length} Icon={Icon} />
          {status === 'Verified' && (
            <>
              <Card title="This Month" value={activities.filter((a) => a.verified_at?.slice(0, 7) === new Date().toISOString().slice(0, 7)).length} Icon={BadgeCheck} iconClass="bg-emerald-50 text-emerald-700" />
              <Card title="Top Category" value={mostCommon('category')} Icon={BadgeCheck} />
              <Card title="Top Student" value={mostCommon('student_name')} Icon={BadgeCheck} />
            </>
          )}
          {status === 'All' && (
            <Card title="Students" value={new Set(activities.map((a) => a.student_id)).size} Icon={Icon} />
          )}
        </div>
        <ActivityBrowser
          activities={activities}
          title={status === 'All' ? 'Pending' : status}
          showReason={status === 'Rejected'}
          reviewActions={status === 'All' || status === 'Pending'}
        />
      </main>
    </StaffLayout>
  )
}
