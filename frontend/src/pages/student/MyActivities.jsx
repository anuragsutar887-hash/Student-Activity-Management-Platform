import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Download, Plus, Search } from 'lucide-react'
import ActivityTable from '../../components/activities/ActivityTable.jsx'
import Button from '../../components/ui/Button.jsx'
import Modal from '../../components/ui/Modal.jsx'
import StudentLayout from '../../layouts/StudentLayout.jsx'
import { deleteActivity, getActivitiesForStudent } from '../../services/activityService.js'
import { useAuth } from '../../context/authContextValue.js'
import { exportStudentActivitiesCsv } from '../../utils/studentExport.js'

export default function MyActivities() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const studentIds = [
    currentUser?.prn,
    currentUser?.roll_no,
    currentUser?.id,
  ].filter(Boolean)
  const [activities, setActivities] = useState(() => getActivitiesForStudent(studentIds))
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All statuses')
  const [category, setCategory] = useState('All categories')
  const [sort, setSort] = useState('newest')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const categories = [...new Set(activities.map((item) => item.category))]
  const filtered = useMemo(() => {
    const result = activities.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()) && (status === 'All statuses' || item.status === status) && (category === 'All categories' || item.category === category))
    return result.sort((a, b) => (sort === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)))
  }, [activities, query, status, category, sort])

  function confirmDelete() {
    deleteActivity(deleteTarget.id)
    setActivities((current) => current.filter((item) => item.id !== deleteTarget.id))
    setDeleteTarget(null)
  }

  return (
    <StudentLayout title="My Activities">
      <div>
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">My Activities</h2>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => exportStudentActivitiesCsv(currentUser, filtered)}
              disabled={filtered.length === 0}
              className="w-full sm:w-auto"
            >
              <Download size={16} /> Export My Activities
            </Button>
            <Button onClick={() => navigate('/student/activity/add')} className="w-full sm:w-auto">
              <Plus size={17} /> Add Achievement
            </Button>
          </div>
        </div>
        <div className="mb-5 grid gap-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_12px_rgba(20,43,74,0.05)] sm:grid-cols-2 lg:grid-cols-5">
          <label className="relative sm:col-span-2">
            <span className="sr-only">Search activities</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search activities..."
              className="saas-input pl-9 pr-3"
            />
          </label>
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="saas-select"
          >
            <option>All statuses</option>
            {['Verified', 'Pending', 'Rejected', 'Draft'].map((item) => <option key={item}>{item}</option>)}
          </select>
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="saas-select"
          >
            <option>All categories</option>
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
          <select
            aria-label="Sort by date"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="saas-select"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
        <section className="saas-table-wrap">
          {filtered.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <ClipboardList className="mx-auto text-slate-300 dark:text-slate-600" size={28} />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No activities match these filters.</p>
            </div>
          ) : (
            <ActivityTable activities={filtered} onEdit={(item) => navigate(`/student/activity/add?edit=${item.id}`)} onDelete={setDeleteTarget} />
          )}
        </section>
        <Modal
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          title="Delete activity?"
          actions={
            <>
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="danger" onClick={confirmDelete}>Delete</Button>
            </>
          }
        >
          {deleteTarget && <p className="text-sm text-slate-600 dark:text-slate-300">"{deleteTarget.name}" will be removed from your activity records.</p>}
        </Modal>
      </div>
    </StudentLayout>
  )
}



