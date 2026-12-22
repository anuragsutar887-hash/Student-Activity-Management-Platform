import { Link } from 'react-router-dom'
import { ArrowUpRight, Pencil, Trash2 } from 'lucide-react'
import StatusBadge from '../ui/StatusBadge.jsx'

export default function ActivityTable({ activities = [], onEdit, onDelete }) {
  return (
    <div>
      <div className="hidden overflow-x-auto md:block">
        <table className="saas-table min-w-[740px]">
          <thead>
            <tr>
              <th scope="col">Activity Title</th>
              <th scope="col">Category</th>
              <th scope="col">Date</th>
              <th scope="col">Status</th>
              <th scope="col" className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((activity) => (
              <tr key={activity.id}>
                <td>
                  <p className="font-semibold text-[#142B4A]">{activity.name}</p>
                  {activity.organizer && (
                    <p className="text-[12px] text-[#64748B]">{activity.organizer}</p>
                  )}
                </td>
                <td className="text-[#64748B]">{activity.category}</td>
                <td className="text-[#64748B] whitespace-nowrap">{activity.date}</td>
                <td><StatusBadge status={activity.status} /></td>
                <td className="text-right">
                  <div className="inline-flex items-center gap-1">
                    <Link
                      to={`/student/activity/${activity.id}`}
                      aria-label={`View ${activity.name}`}
                      className="inline-flex h-8 items-center gap-1 rounded-[6px] px-2.5 text-[13px] font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF]"
                    >
                      View <ArrowUpRight size={14} />
                    </Link>
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(activity)}
                        title="Edit activity"
                        aria-label={`Edit ${activity.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#142B4A] cursor-pointer"
                      >
                        <Pencil size={15} />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(activity)}
                        title="Delete activity"
                        aria-label={`Delete ${activity.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#DC2626] transition hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="divide-y divide-[#E2E8F0] md:hidden">
        {activities.map((activity) => (
          <article key={activity.id} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-heading text-[14px] font-semibold text-[#142B4A]">{activity.name}</h3>
                <p className="mt-0.5 text-[12px] text-[#64748B]">{activity.category} &bull; {activity.date}</p>
              </div>
              <StatusBadge status={activity.status} />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-3">
              <Link
                to={`/student/activity/${activity.id}`}
                className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[#EFF6FF] px-2.5 text-[12px] font-semibold text-[#2563EB]"
              >
                View <ArrowUpRight size={14} />
              </Link>
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(activity)}
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#E2E8F0] px-2.5 text-[12px] font-semibold text-[#142B4A] cursor-pointer"
                >
                  <Pencil size={13} /> Edit
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(activity)}
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[#FEF2F2] px-2.5 text-[12px] font-semibold text-[#DC2626] cursor-pointer"
                >
                  <Trash2 size={13} /> Delete
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
