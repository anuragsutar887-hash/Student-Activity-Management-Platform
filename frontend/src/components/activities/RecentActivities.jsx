import { Link } from 'react-router-dom'
import { ArrowUpRight, Award, CalendarDays } from 'lucide-react'
import StatusBadge from '../ui/StatusBadge.jsx'
import EmptyState from '../ui/EmptyState.jsx'

function getInitials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'S'
}

function formatDate(date) {
  if (!date) return '—'
  try {
    return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${date}T00:00:00Z`))
  } catch {
    return date
  }
}

export default function RecentActivities({
  activities = [],
  title = 'Recent Approved Activities',
  subtitle,
  showStudent = true,
  detailPath = '/student/activity',
  showDetails = true,
}) {
  return (
    <section className="saas-card p-5 sm:p-6">
      <div className="mb-5">
        <h2 className="font-heading text-[18px] font-semibold text-[#142B4A]">{title}</h2>
        {subtitle && <p className="mt-1 text-[13px] text-[#64748B]">{subtitle}</p>}
      </div>
      {activities.length === 0 ? (
        <EmptyState
          Icon={Award}
          title="No approved activities yet"
          description="Verified student activities will appear here once approved."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {activities.map((activity) => (
            <article
              key={activity.id}
              className="flex min-w-0 flex-col rounded-[12px] border border-[#E2E8F0] bg-white p-4 transition duration-150 hover:border-[#CBD5E1] hover:shadow-[0_4px_16px_rgba(20,43,74,0.06)] sm:p-5"
            >
              {showStudent && (
                <div className="mb-3.5 flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[11px] font-bold text-[#2563EB]"
                    aria-hidden="true"
                  >
                    {getInitials(activity.student_name)}
                  </span>
                  <span className="truncate text-[13px] font-semibold text-[#142B4A]">
                    {activity.student_name}
                  </span>
                </div>
              )}

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {!showStudent && (
                    <p className="mb-1 text-[12px] font-semibold text-[#64748B]">{activity.student_name}</p>
                  )}
                  <h3 className="font-heading text-[15px] font-semibold leading-snug text-[#142B4A]">
                    {activity.name}
                  </h3>
                  <p className="mt-1 text-[12px] text-[#64748B]">
                    {activity.category} &bull; {activity.level}
                  </p>
                </div>
                <StatusBadge status={activity.status} />
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-3.5 text-[13px] sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-[#94A3B8]">Organizer</dt>
                  <dd className="mt-0.5 truncate text-[#142B4A]">{activity.organizer || '—'}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-[#94A3B8]">Achievement</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 text-[#142B4A]">
                    <Award size={14} className="shrink-0 text-[#0F9D8A]" />
                    <span className="truncate">{activity.achievement || '—'}</span>
                  </dd>
                </div>
              </dl>

              <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3.5">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#64748B]">
                  <CalendarDays size={14} className="text-[#94A3B8]" />
                  {formatDate(activity.date)}
                </span>
                {showDetails && (
                  <Link
                    to={`${detailPath}/${activity.id}`}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-[6px] px-2.5 py-1 text-[12px] font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF]"
                  >
                    View Details <ArrowUpRight size={14} />
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
