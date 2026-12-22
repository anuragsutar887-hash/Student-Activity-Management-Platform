import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, ExternalLink, RotateCcw, Search, Trash2 } from 'lucide-react'
import StatusBadge from '../ui/StatusBadge.jsx'
import Button from '../ui/Button.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import { getStudents } from '../../services/studentService.js'
import { isStaffSubmitted } from '../../services/activityService.js'

const PAGE_SIZE = 10

export default function ActivityBrowser({
  activities = [],
  basePath = '/staff/verify',
  title = 'Activities',
  withStudent = true,
  showReason = false,
  reviewActions = false,
  onDelete = null,
}) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All')
  const [category, setCategory] = useState('All')
  const [level, setLevel] = useState('All')
  const [year, setYear] = useState('All')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)

  const students = getStudents()
  const q = query.trim().toLowerCase()

  const filtered = useMemo(
    () =>
      [...activities]
        .filter((item) => {
          const student = students.find((person) => String(person.id) === String(item.student_id))
          return (
            (!q || `${item.student_name} ${item.name} ${item.student_id} ${item.organizer}`.toLowerCase().includes(q)) &&
            (status === 'All' || item.status === status) &&
            (category === 'All' || item.category === category) &&
            (level === 'All' || item.level === level) &&
            (year === 'All' || student?.year === year || item.year === year) &&
            (!dateFrom || item.date >= dateFrom) &&
            (!dateTo || item.date <= dateTo)
          )
        })
        .sort((a, b) =>
          sort === 'oldest'
            ? String(a.date || '').localeCompare(String(b.date || ''))
            : sort === 'student'
              ? String(a.student_name || '').localeCompare(String(b.student_name || ''))
              : String(b.date || '').localeCompare(String(a.date || ''))
        ),
    [activities, students, q, status, category, level, year, dateFrom, dateTo, sort]
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const options = (key) => [...new Set(activities.map((item) => item[key]).filter(Boolean))].sort()
  const reset = () => {
    setQuery('')
    setStatus('All')
    setCategory('All')
    setLevel('All')
    setYear('All')
    setDateFrom('')
    setDateTo('')
    setSort('newest')
    setPage(1)
  }

  return (
    <section className="saas-table-wrap">
      <div className="border-b border-[#E2E8F0] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-[18px] font-semibold text-[#142B4A]">{title}</h2>
            <p className="mt-0.5 text-[13px] text-[#64748B]">
              {filtered.length} record{filtered.length === 1 ? '' : 's'} found
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={reset}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Search student, title, PRN, organizer..."
              className="saas-input pl-9 pr-3"
            />
          </div>
          <Select label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1) }} options={['All', 'Pending', 'Verified', 'Rejected', 'Draft']} />
          <Select label="Category" value={category} onChange={(v) => { setCategory(v); setPage(1) }} options={['All', ...options('category')]} />
          <Select label="Level" value={level} onChange={(v) => { setLevel(v); setPage(1) }} options={['All', ...options('level')]} />
          <Select label="Year" value={year} onChange={(v) => { setYear(v); setPage(1) }} options={['All', ...new Set(students.map((s) => s.year).filter(Boolean))]} />
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">From date</label>
            <input
              aria-label="From date"
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1) }}
              className="saas-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">To date</label>
            <input
              aria-label="To date"
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1) }}
              className="saas-input"
            />
          </div>
          <div className="sm:col-span-2 xl:col-span-4 flex justify-end">
            <div className="w-full sm:w-52">
              <Select
                label="Sort"
                value={sort}
                onChange={setSort}
                options={['newest', 'oldest', 'student']}
                labels={{ newest: 'Sort: Newest First', oldest: 'Sort: Oldest First', student: 'Sort: Student Name' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="saas-table min-w-[880px]">
          <thead>
            <tr>
              {withStudent && <th>Submitter / Recipient</th>}
              <th>Activity</th>
              <th>Category / Level</th>
              <th>Date</th>
              <th>Status</th>
              {showReason && <th>Rejection Reason</th>}
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((item) => (
              <tr key={item.id}>
                {withStudent && (
                  <td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-semibold text-[#142B4A]">{item.student_name}</p>
                      {isStaffSubmitted(item) && (
                        <span className="rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                          Staff Added
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-[#64748B] font-mono">
                      {item.student_id || item.prn}
                      {item.roll_no && String(item.roll_no).toUpperCase() !== String(item.student_id || item.prn || '').toUpperCase()
                        ? ` · Roll ${item.roll_no}`
                        : ''}
                    </p>
                  </td>
                )}
                <td>
                  <p className="max-w-xs font-semibold text-[#142B4A]">{item.name}</p>
                  <p className="text-[12px] text-[#64748B]">{item.organizer || 'Organizer not listed'}</p>
                  <p className="text-[11px] text-[#94A3B8]">Achievement: {item.achievement || '—'}</p>
                </td>
                <td>
                  <p className="font-medium text-[#142B4A]">{item.category}</p>
                  <p className="text-[12px] text-[#64748B]">{item.level}</p>
                </td>
                <td className="text-[#64748B] whitespace-nowrap">{item.date}</td>
                <td><StatusBadge status={item.status} /></td>
                {showReason && (
                  <td className="max-w-[200px] text-[#DC2626]">
                    <p className="text-[12px]">{item.rejection_reason || item.remarks || '—'}</p>
                    <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                      {item.rejected_by || ''} {item.rejected_at || ''}
                    </p>
                  </td>
                )}
                <td className="text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <Link
                      to={`${basePath}/${item.id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[#EFF6FF] px-3 text-[12px] font-semibold text-[#2563EB] transition hover:bg-[#DBEAFE]"
                    >
                      View <ExternalLink size={13} />
                    </Link>
                    {reviewActions && item.status === 'Pending' && (
                      <>
                        <Link
                          to={`${basePath}/${item.id}?decision=Verified`}
                          className="inline-flex h-8 items-center rounded-[6px] bg-[#ECFDF5] px-2.5 text-[12px] font-semibold text-[#0F9D8A] hover:bg-[#d1fae5]"
                        >
                          Verify
                        </Link>
                        <Link
                          to={`${basePath}/${item.id}?decision=Rejected`}
                          className="inline-flex h-8 items-center rounded-[6px] bg-[#FEF2F2] px-2.5 text-[12px] font-semibold text-[#DC2626] hover:bg-[#FEE2E2]"
                        >
                          Reject
                        </Link>
                      </>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        aria-label={`Delete ${item.name}`}
                        title="Delete"
                        className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#FEF2F2] text-[#DC2626] transition hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="divide-y divide-[#E2E8F0] md:hidden">
        {paginated.map((item) => (
          <article key={item.id} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="font-semibold text-[#142B4A]">{item.name}</p>
                  {isStaffSubmitted(item) && (
                    <span className="rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                      Staff Added
                    </span>
                  )}
                </div>
                {withStudent && (
                  <p className="mt-0.5 text-[12px] text-[#64748B]">
                    {item.student_name} &bull; {item.student_id || item.prn}
                  </p>
                )}
              </div>
              <StatusBadge status={item.status} />
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#64748B]">
              <span>{item.category} &bull; {item.level}</span>
              <span>{item.date}</span>
            </div>
            {showReason && item.status === 'Rejected' && (
              <p className="rounded-[6px] bg-[#FEF2F2] px-2.5 py-1.5 text-[12px] text-[#DC2626]">
                {item.rejection_reason || item.remarks || 'No reason recorded.'}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                to={`${basePath}/${item.id}`}
                className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[#EFF6FF] px-3 text-[12px] font-semibold text-[#2563EB]"
              >
                View Details <ExternalLink size={13} />
              </Link>
              {reviewActions && item.status === 'Pending' && (
                <>
                  <Link to={`${basePath}/${item.id}?decision=Verified`} className="inline-flex h-8 items-center rounded-[6px] bg-[#ECFDF5] px-2.5 text-[12px] font-semibold text-[#0F9D8A]">Verify</Link>
                  <Link to={`${basePath}/${item.id}?decision=Rejected`} className="inline-flex h-8 items-center rounded-[6px] bg-[#FEF2F2] px-2.5 text-[12px] font-semibold text-[#DC2626]">Reject</Link>
                </>
              )}
              {onDelete && (
                <button type="button" onClick={() => onDelete(item)} className="inline-flex h-8 items-center rounded-[6px] bg-[#FEF2F2] px-2.5 text-[12px] font-semibold text-[#DC2626] cursor-pointer">
                  Delete
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="p-8">
          <EmptyState
            Icon={ClipboardList}
            title="No matching records"
            description={`No ${title.toLowerCase()} match these filter criteria.`}
          />
        </div>
      )}

      {filtered.length > PAGE_SIZE && (
        <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3 text-[13px] text-[#64748B]">
          <span>
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={currentPage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-[12px] font-semibold text-[#142B4A]">{currentPage} / {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}

function Select({ label, value, onChange, options, labels = {} }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="saas-select">
      {options.map((o) => (
        <option key={o} value={o}>
          {labels[o] || (o === 'All' ? `All ${label}` : o)}
        </option>
      ))}
    </select>
  )
}
