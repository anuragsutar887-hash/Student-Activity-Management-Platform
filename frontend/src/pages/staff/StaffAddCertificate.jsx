import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, CalendarDays, CheckCircle2, FilePlus2, Lock, Send } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import DocumentUpload from '../../components/activities/DocumentUpload.jsx'
import CertificateModal from '../../components/activities/CertificateModal.jsx'
import StaffLayout from '../../layouts/StaffLayout.jsx'
import { useAuth } from '../../context/authContextValue.js'
import { createActivity, getActivitiesByStaffEmail } from '../../services/activityService.js'
import { addAuditLog, getStudentsForStaff } from '../../services/academicService.js'
import { getCategories, getStudentById } from '../../services/studentService.js'

const levels = ['College', 'University', 'State', 'National', 'International']

const emptyForm = {
  name: '',
  category: '',
  level: '',
  date: new Date().toISOString().slice(0, 10),
  organizer: '',
  achievement: '',
  description: '',
  targetStudentPrn: '',
  certificate: '',
  certificate_data: '',
}

const inputClass = 'mt-1.5 h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10'

export default function StaffAddCertificate() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const categories = getCategories()
  const staffEmail = currentUser?.email || 'staff@itvertex.edu'
  const staffName = currentUser?.name || 'Batch Coordinator'

  const batchStudents = useMemo(() => {
    const memberships = getStudentsForStaff(staffEmail)
    const seen = new Set()
    return memberships.filter((m) => {
      const k = String(m.student_prn || '').toUpperCase()
      if (!k || seen.has(k)) return false
      seen.add(k)
      return true
    })
  }, [staffEmail])

  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [mySubmissions, setMySubmissions] = useState(() => getActivitiesByStaffEmail(staffEmail))
  const [viewingCert, setViewingCert] = useState(null)

  function setField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const required = ['name', 'category', 'level', 'date', 'organizer', 'achievement', 'description', 'certificate']
    const nextErrors = {}
    required.forEach((field) => {
      if (!String(form[field] ?? '').trim()) {
        nextErrors[field] = field === 'certificate' ? 'Certificate or proof document is required.' : 'This field is required.'
      }
    })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const targetStudent = form.targetStudentPrn ? getStudentById(form.targetStudentPrn) : null

    const created = createActivity({
      name: form.name.trim(),
      category: form.category,
      level: form.level,
      date: form.date,
      organizer: form.organizer.trim(),
      achievement: form.achievement.trim(),
      description: form.description.trim(),
      certificate: form.certificate,
      certificate_data: form.certificate_data || '',
      prn: targetStudent ? targetStudent.prn : `STAFF-${currentUser?.id || 201}`,
      roll_no: targetStudent ? targetStudent.roll_no : 'STAFF',
      student_id: targetStudent ? targetStudent.prn : `STAFF-${currentUser?.id || 201}`,
      student_name: targetStudent ? targetStudent.name : staffName,
      student_email: targetStudent ? targetStudent.email : staffEmail,
      department: currentUser?.department || 'Information Technology',
      year: targetStudent ? targetStudent.year : 'Faculty',
      submitter_role: 'staff',
      submitted_by_email: staffEmail,
      submitted_by_name: staffName,
      approval_authority: 'admin',
      status: 'Pending',
    })

    addAuditLog({
      actor: staffEmail,
      actorRole: 'staff',
      action: 'staff_certificate_submitted',
      targetType: 'activity',
      targetId: String(created.id),
      targetLabel: `"${created.name}" (awaiting Admin approval)`,
      details: { submitterRole: 'staff', targetStudent: targetStudent?.prn || null },
    })

    setForm(emptyForm)
    setMySubmissions(getActivitiesByStaffEmail(staffEmail))
    setMessage('Certificate submitted to Admin for approval. It remains hidden until approved by the Administrator.')
  }

  return (
    <StaffLayout title="Add Certificate">
      <main className="mx-auto max-w-4xl space-y-8">
        <div>
          <button
            type="button"
            onClick={() => navigate('/staff/dashboard')}
            className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-700 transition"
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </button>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl flex items-center gap-2.5">
            <FilePlus2 className="text-indigo-600 dark:text-amber-400" size={26} />
            Add Certificate (Staff Submission)
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Certificates added by staff require Administrator approval and remain hidden from everyone until approved.
          </p>
        </div>

        {message && (
          <div role="status" className="flex items-center gap-2 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 p-4 text-sm font-medium text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-8" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Certificate / Activity Title <span className="text-rose-500">*</span>
              </label>
              <input
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="e.g. Faculty FDP on Cloud Architecture"
                className={inputClass}
              />
              {errors.name && <p className="mt-1 text-xs font-medium text-rose-600">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Recipient (Self or Batch Student)
              </label>
              <select
                value={form.targetStudentPrn}
                onChange={(e) => setField('targetStudentPrn', e.target.value)}
                className={inputClass}
              >
                <option value="">Staff Credential ({staffName})</option>
                {batchStudents.map((m) => (
                  <option key={m.student_prn} value={m.student_prn}>
                    Student: {m.student_name} ({m.student_prn})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.category}
                onChange={(e) => setField('category', e.target.value)}
                className={inputClass}
              >
                <option value="">Select Category</option>
                {categories.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
              {errors.category && <p className="mt-1 text-xs font-medium text-rose-600">{errors.category}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Level <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.level}
                onChange={(e) => setField('level', e.target.value)}
                className={inputClass}
              >
                <option value="">Select Level</option>
                {levels.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
              {errors.level && <p className="mt-1 text-xs font-medium text-rose-600">{errors.level}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setField('date', e.target.value)}
                  className={inputClass}
                />
                <CalendarDays size={16} className="pointer-events-none absolute right-3.5 top-4 text-slate-400" />
              </div>
              {errors.date && <p className="mt-1 text-xs font-medium text-rose-600">{errors.date}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Organizer / Issuing Body <span className="text-rose-500">*</span>
              </label>
              <input
                value={form.organizer}
                onChange={(e) => setField('organizer', e.target.value)}
                placeholder="e.g. AICTE / IEEE / AWS"
                className={inputClass}
              />
              {errors.organizer && <p className="mt-1 text-xs font-medium text-rose-600">{errors.organizer}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Achievement / Distinction <span className="text-rose-500">*</span>
            </label>
            <input
              value={form.achievement}
              onChange={(e) => setField('achievement', e.target.value)}
              placeholder="e.g. Completed with Elite Gold / Resource Person"
              className={inputClass}
            />
            {errors.achievement && <p className="mt-1 text-xs font-medium text-rose-600">{errors.achievement}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows="3"
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-3 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-600"
            />
            {errors.description && <p className="mt-1 text-xs font-medium text-rose-600">{errors.description}</p>}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Upload Certificate File <span className="text-rose-500">*</span>
              </label>
              <span className="text-xs text-slate-400">PDF, JPG, PNG up to 10 MB</span>
            </div>
            <DocumentUpload
              value={form.certificate}
              onChange={(result) => {
                if (result && typeof result === 'object') {
                  setField('certificate', result.name)
                  setField('certificate_data', result.data || '')
                } else {
                  setField('certificate', result || '')
                  setField('certificate_data', '')
                }
              }}
            />
            {errors.certificate && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.certificate}</p>}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800 pt-5">
            <Button type="button" variant="secondary" onClick={() => navigate('/staff/dashboard')}>
              Cancel
            </Button>
            <Button type="submit" className="gap-2">
              <Send size={16} /> Submit for Admin Approval
            </Button>
          </div>
        </form>

        {/* Staff's Own Submitted Certificates */}
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">My Submitted Certificates ({mySubmissions.length})</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Certificates remain locked until approved by the Administrator.
          </p>

          {mySubmissions.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-400">
              You have not added any certificates yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {mySubmissions.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{item.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      For: {item.student_name} &bull; {item.category} &bull; {item.level} &bull; {item.date}
                    </p>
                    {item.status === 'Rejected' && item.rejection_reason && (
                      <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">Admin Feedback: {item.rejection_reason}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={item.status} />
                    {item.status === 'Verified' ? (
                      <Button variant="secondary" onClick={() => setViewingCert(item)} className="text-xs py-1.5">
                        View Certificate
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                        <Lock size={12} /> Hidden until Admin approves
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <CertificateModal open={Boolean(viewingCert)} onClose={() => setViewingCert(null)} activity={viewingCert} />
      </main>
    </StaffLayout>
  )
}
