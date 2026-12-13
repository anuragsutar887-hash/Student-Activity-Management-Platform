import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, Building2, CheckSquare, Eye, FileText, Lock, Trash2, UserRound, XCircle } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import Modal from '../../components/ui/Modal.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import CertificateModal from '../../components/activities/CertificateModal.jsx'
import StaffLayout from '../../layouts/StaffLayout.jsx'
import AdminLayout from '../../layouts/AdminLayout.jsx'
import { useAuth } from '../../context/authContextValue.js'
import {
  canViewCertificate,
  deleteActivity,
  getActivityById,
  getApprovingAuthority,
  isStaffSubmitted,
  rejectActivity,
  verifyActivity,
} from '../../services/activityService.js'
import { addAuditLog, isStaffAuthorizedForStudent } from '../../services/academicService.js'

const CRITERIA_OPTIONS = [
  'Certificate authenticity & clear document scan verified',
  'Student name, PRN, and event details match submission',
  'Valid organizer, event date, and participation/award level',
  'Meets department accreditation / co-curricular criteria',
]

export default function VerifyActivity() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const isAdmin = String(currentUser?.role).toLowerCase() === 'admin'
  const isStaff = String(currentUser?.role).toLowerCase() === 'staff'
  const [activity, setActivity] = useState(() => getActivityById(id))
  const [reason, setReason] = useState('')
  const [decision, setDecision] = useState(() => (['Verified', 'Rejected'].includes(searchParams.get('decision')) ? searchParams.get('decision') : ''))
  const [selectedCriteria, setSelectedCriteria] = useState(CRITERIA_OPTIONS)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [certModalOpen, setCertModalOpen] = useState(false)

  const listPath = isAdmin
    ? window.location.pathname.startsWith('/admin/verification')
      ? '/admin/verification'
      : '/admin/activities'
    : '/staff/submissions'

  const reviewerEmail = String(currentUser?.email || '').toLowerCase()
  const submitterEmail = String(activity?.submitted_by_email || activity?.student_email || activity?.email || '').toLowerCase()
  const submitterName = String(activity?.student_name || '').toLowerCase()
  const reviewerName = currentUser?.name || ''

  const staffSubmitted = isStaffSubmitted(activity)
  const isSelfReview = isStaff && (
    (reviewerEmail && submitterEmail && reviewerEmail === submitterEmail) ||
    (reviewerName && submitterName && reviewerName.toLowerCase() === submitterName)
  )
  const isAuthorizedBatchStaff = isStaff && activity
    ? isStaffAuthorizedForStudent(reviewerEmail, [activity.prn, activity.roll_no, activity.student_id])
    : false

  // Staff can only review student submissions from their assigned batches; staff submissions require Admin approval
  const reviewBlocked = isStaff && (isSelfReview || staffSubmitted || !isAuthorizedBatchStaff)
  const canInspectCertificate = canViewCertificate(activity, currentUser, {
    inReviewQueue: true,
    isAuthorizedBatchStaff,
  })

  function toggleCriterion(label) {
    setSelectedCriteria((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    )
  }

  function confirmDecision() {
    if (reviewBlocked) {
      setError('You are not authorized to review this submission.')
      return
    }
    if (decision === 'Verified' && selectedCriteria.length === 0) {
      setError('Select at least one verification criterion before approving.')
      return
    }
    if (decision === 'Rejected' && !reason.trim()) {
      setError('Enter a reason or instructions for revision.')
      return
    }
    const actorName = currentUser?.name || (isAdmin ? 'System Administrator' : 'Batch Coordinator')
    const updated = decision === 'Verified'
      ? verifyActivity(id, actorName, selectedCriteria)
      : rejectActivity(id, reason, actorName, selectedCriteria)

    if (!updated) {
      setError('The activity could not be updated.')
      return
    }

    addAuditLog({
      actor: currentUser?.email || actorName,
      actorRole: currentUser?.role || 'staff',
      action: decision === 'Verified' ? 'activity_approved' : 'activity_rejected',
      targetType: 'activity',
      targetId: String(id),
      targetLabel: `"${activity.name}" by ${activity.student_name}`,
      details: { decision, criteria: selectedCriteria, reason: reason || null },
    })

    setActivity(updated)
    setNotice(`Certificate ${decision.toLowerCase()} successfully.`)
    setDecision('')
    setReason('')
    setError('')
    window.setTimeout(() => navigate(listPath), 850)
  }

  function handleAdminDelete() {
    if (!isAdmin || !activity) return
    deleteActivity(activity.id)
    addAuditLog({
      actor: currentUser?.email || 'admin@itvertex.edu',
      actorRole: 'admin',
      action: 'certificate_deleted',
      targetType: 'activity',
      targetId: String(activity.id),
      targetLabel: `"${activity.name}" by ${activity.student_name}`,
    })
    setDeleteConfirmOpen(false)
    navigate(listPath, { replace: true })
  }

  const Layout = isAdmin ? AdminLayout : StaffLayout

  return (
    <Layout title="Certificate Review & Verification">
      <main className="mx-auto max-w-5xl">
        <Link
          to={listPath}
          className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-400 transition"
        >
          <ArrowLeft size={16} /> Back to queue
        </Link>

        {!activity ? (
          <section className="rounded-3xl bg-white dark:bg-slate-800/60 p-10 text-center border border-slate-200 dark:border-slate-700">
            <h1 className="text-lg font-bold text-slate-800 dark:text-slate-200">Record not found</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">This certificate may have been deleted.</p>
          </section>
        ) : (
          <>
            {notice && (
              <div role="status" className="mb-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 p-4 text-sm font-semibold text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                {notice}
              </div>
            )}

            {/* Main Info */}
            <section className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                      {staffSubmitted ? 'Staff Certificate Submission' : 'Student Submission'}
                    </p>
                    {staffSubmitted && (
                      <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                        Admin Approval Required
                      </span>
                    )}
                  </div>
                  <h1 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100 sm:text-3xl">{activity.name}</h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Submitted by {activity.submitted_by_name || activity.student_name} on {activity.submitted_at || activity.date}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={activity.status} size="md" />
                  {isAdmin && (
                    <Button variant="danger" onClick={() => setDeleteConfirmOpen(true)} className="gap-1.5 text-xs py-1.5">
                      <Trash2 size={14} /> Delete
                    </Button>
                  )}
                </div>
              </div>

              <dl className="mt-7 grid gap-x-8 gap-y-5 border-t border-slate-100 dark:border-slate-700 pt-6 sm:grid-cols-2 lg:grid-cols-3">
                <Detail Icon={UserRound} label="Recipient & PRN" value={`${activity.student_name} (${activity.student_id || activity.prn})`} />
                <Detail Icon={Building2} label="Department" value={activity.department || 'Information Technology'} />
                <Detail label="Academic Year" value={activity.year || '2nd Year'} />
                <Detail label="Category & Level" value={`${activity.category} · ${activity.level}`} />
                <Detail label="Date of Event" value={activity.date} />
                <Detail label="Organizer" value={activity.organizer} />
                <Detail label="Achievement" value={activity.achievement} />
                <Detail label="Description" value={activity.description} />
                {activity.verified_by && <Detail label="Approved By" value={`${activity.verified_by} on ${activity.verified_at || ''}`} />}
                {activity.status === 'Rejected' && (
                  <Detail label="Rejection Reason" value={activity.rejection_reason || activity.remarks || 'No reason specified'} />
                )}
              </dl>
            </section>

            {/* Documents & Certificate (Strictly hidden unless authorized reviewer or Verified) */}
            <section className="mt-6 rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Certificate &amp; Evidence File</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Certificates stay hidden from everyone until approved by the {getApprovingAuthority(activity) === 'admin' ? 'Administrator' : 'Batch Staff Coordinator'}.
              </p>

              {!canInspectCertificate ? (
                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-xs text-amber-800 dark:text-amber-300 font-semibold">
                  <Lock size={16} className="shrink-0" />
                  <span>
                    Certificate hidden: Only the designated approving authority ({getApprovingAuthority(activity) === 'admin' ? 'Administrator' : 'assigned batch staff'}) can inspect or approve this submission.
                  </span>
                </div>
              ) : activity.certificate ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-900/20 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                      <FileText size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-indigo-950 dark:text-indigo-200">{activity.certificate}</p>
                      <p className="text-xs text-indigo-700 dark:text-indigo-400">Inspect proof against criteria before decision</p>
                    </div>
                  </div>
                  <Button onClick={() => setCertModalOpen(true)} className="gap-1.5 text-xs py-1.5">
                    <Eye size={14} /> Inspect Certificate
                  </Button>
                </div>
              ) : (
                <div className="mt-4 rounded-2xl bg-slate-50 dark:bg-slate-700/50 p-4 text-xs text-slate-500 dark:text-slate-400">
                  No certificate file is attached to this record.
                </div>
              )}
            </section>

            {/* Criteria Checklist + Decision Panel */}
            <section className="mt-6 rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-6 shadow-sm space-y-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <CheckSquare size={17} className="text-indigo-600" /> Verification Criteria &amp; Decision
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Evaluate against criteria before approving or rejecting.
                  </p>
                </div>
                {reviewBlocked ? (
                  <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-800 dark:text-amber-300 font-semibold">
                    {isSelfReview
                      ? 'You cannot approve your own submission.'
                      : staffSubmitted
                        ? 'Staff-submitted certificates can only be approved by the Administrator.'
                        : 'This student is not in your assigned batch.'}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      onClick={() => { setError(''); setDecision('Verified') }}
                      disabled={activity.status === 'Verified'}
                      className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <BadgeCheck size={17} /> Approve Certificate
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => { setError(''); setDecision('Rejected') }}
                      disabled={activity.status === 'Rejected'}
                      className="gap-1.5"
                    >
                      <XCircle size={17} /> Reject Certificate
                    </Button>
                  </div>
                )}
              </div>

              {!reviewBlocked && activity.status === 'Pending' && (
                <div className="grid gap-2 sm:grid-cols-2 border-t border-slate-100 dark:border-slate-700 pt-4">
                  {CRITERIA_OPTIONS.map((criterion) => (
                    <label
                      key={criterion}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800 p-3 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCriteria.includes(criterion)}
                        onChange={() => toggleCriterion(criterion)}
                        className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>{criterion}</span>
                    </label>
                  ))}
                </div>
              )}
            </section>

            {/* Decision Confirmation Modal */}
            <Modal
              open={Boolean(decision)}
              onClose={() => { setDecision(''); setError('') }}
              title={decision === 'Rejected' ? 'Provide Rejection Reason' : 'Confirm Certificate Approval'}
              actions={
                <>
                  <Button variant="secondary" onClick={() => { setDecision(''); setError('') }}>Cancel</Button>
                  <Button variant={decision === 'Rejected' ? 'danger' : 'primary'} onClick={confirmDecision}>
                    {decision === 'Rejected' ? 'Submit Rejection' : 'Confirm & Approve'}
                  </Button>
                </>
              }
            >
              {decision === 'Rejected' ? (
                <div>
                  <p className="text-xs text-slate-500 mb-2">
                    Enter the criteria discrepancy or revision reason:
                  </p>
                  <textarea
                    rows="3"
                    value={reason}
                    onChange={(e) => { setReason(e.target.value); setError('') }}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm outline-none focus:border-indigo-600"
                  />
                  {error && <span role="alert" className="mt-1 block text-xs text-rose-600 font-medium">{error}</span>}
                </div>
              ) : (
                <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <p>
                    Approve <strong>{activity.name}</strong> ({selectedCriteria.length}/{CRITERIA_OPTIONS.length} criteria verified)?
                  </p>
                  <p className="text-xs text-slate-500">
                    Once approved, this certificate becomes visible across the portal.
                  </p>
                  {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
                </div>
              )}
            </Modal>

            {/* Admin Delete Modal */}
            <Modal
              open={deleteConfirmOpen}
              onClose={() => setDeleteConfirmOpen(false)}
              title="Delete Certificate?"
              actions={
                <>
                  <Button variant="secondary" onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
                  <Button variant="danger" onClick={handleAdminDelete}>Delete Permanently</Button>
                </>
              }
            >
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Permanently delete <strong>{activity.name}</strong> and its certificate? This cannot be undone.
              </p>
            </Modal>

            {/* Certificate Modal (only allowed in review queue for authorized authority, or once Verified) */}
            <CertificateModal
              open={certModalOpen}
              onClose={() => setCertModalOpen(false)}
              activity={activity}
              allowUnapprovedReview={canInspectCertificate}
            />
          </>
        )}
      </main>
    </Layout>
  )
}

function Detail({ Icon, label, value }) {
  return (
    <div className="flex gap-2.5">
      {Icon && <Icon size={17} className="mt-0.5 shrink-0 text-indigo-600" />}
      <div>
        <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</dt>
        <dd className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-200">{value || '—'}</dd>
      </div>
    </div>
  )
}
