import { useMemo, useState } from 'react'
import { Ban, BookOpen, CheckCircle2, ChevronRight, FileUp, Search, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react'
import StaffLayout from '../../layouts/StaffLayout.jsx'
import Modal from '../../components/ui/Modal.jsx'
import BulkStudentPdfModal from '../../components/students/BulkStudentPdfModal.jsx'
import { useAuth } from '../../context/authContextValue.js'
import {
  addAuditLog,
  enrollStudent,
  getAcademicClassById,
  getClassMemberships,
  getStaffAssignments,
  removeStudentFromAllClasses,
  removeStudentFromClass,
} from '../../services/academicService.js'
import {
  banStudent,
  getDepartments,
  getStudentById,
  getStudents,
  removeStudent,
  saveStudent,
  unbanStudent,
} from '../../services/studentService.js'
import { deleteActivitiesByStudent } from '../../services/activityService.js'

function classLabel(c) {
  return `${c.academic_session} - ${c.year_level} - ${c.department}${c.division ? ` (${c.division})` : ''}`
}

export default function MyGroups() {
  const { currentUser } = useAuth()
  const staffEmail = currentUser?.email || ''

  const assignments = getStaffAssignments({ staffEmail, status: 'Active' })
  const myClasses = assignments.map((a) => getAcademicClassById(a.class_id)).filter(Boolean)

  const [selectedClass, setSelectedClass] = useState(() => myClasses[0] || null)
  const [memberships, setMemberships] = useState(() =>
    myClasses[0] ? getClassMemberships({ classId: myClasses[0].id, status: 'Active' }) : []
  )
  const [studentsTick, setStudentsTick] = useState(0)

  const [addOpen, setAddOpen] = useState(false)
  const [bulkPdfOpen, setBulkPdfOpen] = useState(false)
  const [addMode, setAddMode] = useState('create') // 'create' | 'existing'
  const [newStudent, setNewStudent] = useState({
    name: '',
    roll_no: '',
    prn: '',
    email: '',
    password: 'Student@2026',
    year: '2nd Year',
    department: 'Information Technology',
  })

  const [enrollSearch, setEnrollSearch] = useState('')
  const [enrollSelected, setEnrollSelected] = useState(null)

  const [banTarget, setBanTarget] = useState(null)
  const [banReason, setBanReason] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  const allStudents = useMemo(() => {
    void studentsTick
    return getStudents()
  }, [studentsTick])

  const departments = getDepartments()

  function showNotice(msg) {
    setNotice(msg)
    window.setTimeout(() => setNotice(''), 4500)
  }

  function refreshGroup(targetClass = selectedClass) {
    setStudentsTick((t) => t + 1)
    if (targetClass) {
      setMemberships(getClassMemberships({ classId: targetClass.id, status: 'Active' }))
    }
  }

  function selectClass(c) {
    setSelectedClass(c)
    setMemberships(getClassMemberships({ classId: c.id, status: 'Active' }))
  }

  const enrollSuggestions = useMemo(() => {
    const q = enrollSearch.trim().toLowerCase()
    const enrolled = new Set(memberships.map((m) => String(m.student_prn || '').toLowerCase()))
    return allStudents
      .filter((s) => {
        const prn = String(s.prn || s.default_prn || '').toLowerCase()
        if (enrolled.has(prn)) return false
        if (!q) return true
        return `${s.name} ${s.email} ${prn} ${s.roll_no}`.toLowerCase().includes(q)
      })
      .slice(0, 8)
  }, [enrollSearch, memberships, allStudents])

  function handleCreateAndAddStudent(e) {
    e.preventDefault()
    setFormError('')
    if (!selectedClass) return
    const name = newStudent.name.trim()
    const rollNo = newStudent.roll_no.trim().toUpperCase()
    const prn = newStudent.prn.trim().toUpperCase()
    const email = newStudent.email.trim().toLowerCase()
    const password = newStudent.password.trim() || 'Student@2026'

    if (!name || !rollNo || !prn || !email) {
      setFormError('Name, Roll No, PRN, and Email are all required.')
      return
    }
    if (getStudentById(prn) || getStudentById(rollNo) || getStudentById(email)) {
      setFormError('A student with this PRN, Roll No, or Email already exists. Use "Enroll Existing" instead.')
      return
    }

    try {
      const created = saveStudent({
        name,
        roll_no: rollNo,
        prn,
        default_prn: prn,
        email,
        password,
        year: newStudent.year,
        department: newStudent.department,
        status: 'Active',
      })
      enrollStudent(
        {
          studentPrn: created.prn,
          studentName: created.name,
          studentEmail: created.email,
          classId: selectedClass.id,
        },
        staffEmail,
        'staff'
      )
      addAuditLog({
        actor: staffEmail,
        actorRole: 'staff',
        action: 'staff_added_student',
        targetType: 'student',
        targetId: created.prn,
        targetLabel: `${created.name} (${created.prn}) added to ${classLabel(selectedClass)}`,
      })
      refreshGroup(selectedClass)
      setAddOpen(false)
      setNewStudent({
        name: '',
        roll_no: '',
        prn: '',
        email: '',
        password: 'Student@2026',
        year: '2nd Year',
        department: 'Information Technology',
      })
      showNotice(`Student "${created.name}" (${created.prn}) created and added to batch.`)
    } catch (err) {
      setFormError(err.message || 'Could not add student.')
    }
  }

  function handleEnrollExisting(e) {
    e.preventDefault()
    setFormError('')
    if (!enrollSelected) {
      setFormError('Please select a student.')
      return
    }
    if (!selectedClass) return
    try {
      const prn = String(enrollSelected.prn || enrollSelected.default_prn || enrollSelected.roll_no || '')
      enrollStudent(
        {
          studentPrn: prn,
          studentName: enrollSelected.name,
          studentEmail: enrollSelected.email,
          classId: selectedClass.id,
        },
        staffEmail,
        'staff'
      )
      refreshGroup(selectedClass)
      setAddOpen(false)
      setEnrollSearch('')
      setEnrollSelected(null)
      showNotice(`${enrollSelected.name} enrolled in batch successfully.`)
    } catch (err) {
      setFormError(err.message)
    }
  }

  function handleConfirmBan() {
    if (!banTarget) return
    const isBanned = banTarget.studentStatus === 'Banned'
    if (isBanned) {
      unbanStudent(banTarget.student_prn)
      addAuditLog({
        actor: staffEmail,
        actorRole: 'staff',
        action: 'student_unbanned',
        targetType: 'student',
        targetId: banTarget.student_prn,
        targetLabel: `${banTarget.student_name} (${banTarget.student_prn}) unbanned`,
      })
      showNotice(`${banTarget.student_name} has been unbanned and can log in again.`)
    } else {
      banStudent(banTarget.student_prn, banReason || 'Banned by batch coordinator')
      addAuditLog({
        actor: staffEmail,
        actorRole: 'staff',
        action: 'student_banned',
        targetType: 'student',
        targetId: banTarget.student_prn,
        targetLabel: `${banTarget.student_name} (${banTarget.student_prn}) banned`,
        details: { reason: banReason || null },
      })
      showNotice(`${banTarget.student_name} has been banned from the portal.`)
    }
    setBanTarget(null)
    setBanReason('')
    refreshGroup()
  }

  function handleConfirmDelete(deleteCompletely) {
    if (!deleteTarget) return
    if (deleteCompletely) {
      removeStudent(deleteTarget.student_prn)
      removeStudentFromAllClasses([deleteTarget.student_prn, deleteTarget.student_email], staffEmail)
      deleteActivitiesByStudent([deleteTarget.student_prn, deleteTarget.student_email])
      addAuditLog({
        actor: staffEmail,
        actorRole: 'staff',
        action: 'student_deleted_by_staff',
        targetType: 'student',
        targetId: deleteTarget.student_prn,
        targetLabel: `${deleteTarget.student_name} (${deleteTarget.student_prn}) deleted from batch & portal`,
      })
      showNotice(`${deleteTarget.student_name} was deleted from your batch and the portal.`)
    } else {
      removeStudentFromClass(deleteTarget.id, staffEmail, 'staff')
      showNotice(`${deleteTarget.student_name} removed from this batch.`)
    }
    setDeleteTarget(null)
    refreshGroup()
  }

  const inputClass = 'mt-1 h-10 w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500'
  const labelClass = 'block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300'

  return (
    <StaffLayout title="My Batch & Students">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">My Batch</h1>
        </div>

        {notice && (
          <div role="status" className="flex items-center justify-between rounded-[12px] border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 p-4 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')}><X size={16} /></button>
          </div>
        )}

        {myClasses.length === 0 ? (
          <div className="rounded-[12px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-10 text-center">
            <BookOpen className="mx-auto mb-3 text-slate-300" size={36} />
            <h3 className="font-semibold text-slate-700 dark:text-slate-300">No assigned batch</h3>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Assigned Batches List */}
            <div className="lg:col-span-2 space-y-3">
              {myClasses.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectClass(c)}
                  className={`w-full rounded-[12px] border p-4 text-left transition ${
                    selectedClass?.id === c.id
                      ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-indigo-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {c.year_level} — {c.department}
                      </p>
                      <p className="text-xs text-slate-400">
                        {c.academic_session}{c.division ? ` · Div ${c.division}` : ''}
                      </p>
                    </div>
                    <ChevronRight size={14} className="text-slate-400" />
                  </div>
                </button>
              ))}
            </div>

            {/* Batch Student Controls */}
            <div className="lg:col-span-3">
              {!selectedClass ? (
                <div className="rounded-[12px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-12 text-center">
                  <BookOpen className="mx-auto mb-3 text-slate-300" size={40} />
                  <p className="text-slate-500 dark:text-slate-400">Select a batch to manage students</p>
                </div>
              ) : (
                <div className="rounded-[12px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-slate-900 dark:text-slate-100">{classLabel(selectedClass)}</h2>
                      <p className="text-sm text-slate-400">{memberships.length} student{memberships.length === 1 ? '' : 's'} in batch</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        id="btn-import-pdf-batch"
                        type="button"
                        onClick={() => setBulkPdfOpen(true)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#2563EB]/30 bg-[#EFF6FF] px-3.5 text-[12px] font-semibold text-[#2563EB] hover:bg-[#DBEAFE] transition cursor-pointer"
                      >
                        <FileUp size={14} /> Import PDF
                      </button>
                      <button
                        id="btn-add-batch-student"
                        type="button"
                        onClick={() => {
                          setFormError('')
                          setAddMode('create')
                          setEnrollSearch('')
                          setEnrollSelected(null)
                          setAddOpen(true)
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#2563EB] px-3.5 text-[12px] font-semibold text-white hover:bg-[#1D4ED8] transition cursor-pointer"
                      >
                        <UserPlus size={14} /> Add Student to Batch
                      </button>
                    </div>
                  </div>

                  {memberships.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-6">No students in this batch yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {memberships.map((m) => {
                        const studentObj = getStudentById(m.student_prn)
                        const studentStatus = studentObj?.status || 'Active'
                        const isBanned = studentStatus === 'Banned'
                        return (
                          <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{m.student_name}</p>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    isBanned
                                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                  }`}
                                >
                                  {studentStatus}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500">
                                PRN: {m.student_prn}{m.student_email ? ` • ${m.student_email}` : ''}
                              </p>
                              {isBanned && studentObj?.ban_reason && (
                                <p className="text-[11px] text-rose-500 mt-0.5">Reason: {studentObj.ban_reason}</p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setBanTarget({ ...m, studentStatus })
                                  setBanReason('')
                                }}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                                  isBanned
                                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                                    : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
                                }`}
                              >
                                {isBanned ? <><ShieldCheck size={12} /> Unban</> : <><Ban size={12} /> Ban</>}
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeleteTarget(m)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/30 px-2.5 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition"
                              >
                                <Trash2 size={12} /> Delete
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add / Enroll Student Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Student to Batch">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => { setAddMode('create'); setFormError('') }}
              className={`rounded-lg py-1.5 text-xs font-bold transition ${addMode === 'create' ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-white shadow-xs' : 'text-slate-500'}`}
            >
              Create New Student
            </button>
            <button
              type="button"
              onClick={() => { setAddMode('existing'); setFormError('') }}
              className={`rounded-lg py-1.5 text-xs font-bold transition ${addMode === 'existing' ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-white shadow-xs' : 'text-slate-500'}`}
            >
              Enroll Existing Student
            </button>
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-50 dark:bg-rose-900/20 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {formError}
            </p>
          )}

          {addMode === 'create' ? (
            <form onSubmit={handleCreateAndAddStudent} className="space-y-3">
              <div>
                <label className={labelClass}>Full Name *</label>
                <input
                  required
                  value={newStudent.name}
                  onChange={(e) => setNewStudent((s) => ({ ...s, name: e.target.value }))}
                  placeholder="e.g. Priya Sharma"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Roll No *</label>
                  <input
                    required
                    value={newStudent.roll_no}
                    onChange={(e) => setNewStudent((s) => ({ ...s, roll_no: e.target.value }))}
                    placeholder="e.g. C61"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>PRN *</label>
                  <input
                    required
                    value={newStudent.prn}
                    onChange={(e) => setNewStudent((s) => ({ ...s, prn: e.target.value }))}
                    placeholder="e.g. 112103061"
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Email *</label>
                  <input
                    type="email"
                    required
                    value={newStudent.email}
                    onChange={(e) => setNewStudent((s) => ({ ...s, email: e.target.value }))}
                    placeholder="student2@itvertex.edu"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Password *</label>
                  <input
                    type="text"
                    required
                    value={newStudent.password}
                    onChange={(e) => setNewStudent((s) => ({ ...s, password: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Year</label>
                  <select
                    value={newStudent.year}
                    onChange={(e) => setNewStudent((s) => ({ ...s, year: e.target.value }))}
                    className={inputClass}
                  >
                    {['1st Year', '2nd Year', '3rd Year', '4th Year'].map((yr) => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Department</label>
                  <select
                    value={newStudent.department}
                    onChange={(e) => setNewStudent((s) => ({ ...s, department: e.target.value }))}
                    className={inputClass}
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border border-slate-200 dark:border-slate-600 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Cancel</button>
                <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700">Create &amp; Add</button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleEnrollExisting} className="space-y-4">
              <div>
                <label className={labelClass}>Search Unenrolled Student</label>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Name, PRN, email, roll no…"
                    value={enrollSearch}
                    onChange={(e) => { setEnrollSearch(e.target.value); setEnrollSelected(null) }}
                    className={`${inputClass} pl-9`}
                  />
                </div>
                {enrollSuggestions.length > 0 && (
                  <div className="mt-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 overflow-hidden">
                    {enrollSuggestions.map((s) => (
                      <button
                        key={s.roll_no}
                        type="button"
                        onClick={() => { setEnrollSelected(s); setEnrollSearch(s.name) }}
                        className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-indigo-50 dark:hover:bg-indigo-900/20 border-b border-slate-100 dark:border-slate-700 last:border-0"
                      >
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{s.name}</span>
                        <span className="text-xs font-mono text-slate-400">{s.prn || s.default_prn}</span>
                      </button>
                    ))}
                  </div>
                )}
                {enrollSelected && (
                  <p className="mt-2 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 size={13} className="inline mr-1" /> Selected: {enrollSelected.name}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border border-slate-200 dark:border-slate-600 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Cancel</button>
                <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700">Enroll</button>
              </div>
            </form>
          )}
        </div>
      </Modal>

      {/* Ban / Unban Modal */}
      <Modal
        open={Boolean(banTarget)}
        onClose={() => setBanTarget(null)}
        title={banTarget?.studentStatus === 'Banned' ? 'Unban Student' : 'Ban Student'}
      >
        <div className="space-y-4">
          {banTarget?.studentStatus === 'Banned' ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Unban <strong>{banTarget?.student_name}</strong> ({banTarget?.student_prn})? They will be able to sign in again.
            </p>
          ) : (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Ban <strong>{banTarget?.student_name}</strong> ({banTarget?.student_prn})? Banned students cannot log in or submit new certificates.
              </p>
              <div>
                <label className={labelClass}>Ban Reason (optional)</label>
                <input
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="e.g. Invalid certificate submission"
                  className={inputClass}
                />
              </div>
            </>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBanTarget(null)} className="rounded-xl border border-slate-200 dark:border-slate-600 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Cancel</button>
            <button
              type="button"
              onClick={handleConfirmBan}
              className={`rounded-xl px-4 py-2 text-xs font-bold text-white ${banTarget?.studentStatus === 'Banned' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-600 hover:bg-amber-700'}`}
            >
              {banTarget?.studentStatus === 'Banned' ? 'Confirm Unban' : 'Confirm Ban'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Student Modal */}
      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete Student from Batch">
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Choose whether to remove <strong>{deleteTarget?.student_name}</strong> only from this batch, or permanently delete their student account from the portal.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setDeleteTarget(null)} className="rounded-xl border border-slate-200 dark:border-slate-600 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Cancel</button>
            <button type="button" onClick={() => handleConfirmDelete(false)} className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700">Remove from Batch</button>
            <button type="button" onClick={() => handleConfirmDelete(true)} className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700">Delete Student</button>
          </div>
        </div>
      </Modal>
      {/* Bulk Import Students from PDF Modal */}
      <BulkStudentPdfModal
        open={bulkPdfOpen}
        onClose={() => setBulkPdfOpen(false)}
        selectedClass={selectedClass}
        availableClasses={myClasses}
        actorEmail={staffEmail}
        actorRole="staff"
        onImported={({ createdCount, enrolledCount, failed }) => {
          refreshGroup(selectedClass)
          const parts = []
          if (createdCount > 0) parts.push(`${createdCount} account${createdCount === 1 ? '' : 's'} created`)
          if (enrolledCount > 0) parts.push(`${enrolledCount} enrolled`)
          if (failed?.length) parts.push(`${failed.length} failed`)
          showNotice(`PDF import complete: ${parts.join(', ') || 'no changes made'}.`)
        }}
      />
    </StaffLayout>
  )
}
