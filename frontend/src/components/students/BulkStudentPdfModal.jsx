import { useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  LoaderCircle,
  Lock,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import Modal from '../ui/Modal.jsx'
import Button from '../ui/Button.jsx'
import { parseStudentText, parseStudentsFromPdf } from '../../utils/studentPdfParser.js'
import { getDepartments, getStudentById, saveStudent } from '../../services/studentService.js'
import { addAuditLog, enrollStudent, getClassMemberships } from '../../services/academicService.js'

function mapBatchYearLevel(yearLevel = '') {
  const norm = String(yearLevel).trim().toLowerCase()
  if (norm === 'fy' || norm.includes('1st')) return '1st Year'
  if (norm === 'sy' || norm.includes('2nd')) return '2nd Year'
  if (norm === 'ty' || norm.includes('3rd')) return '3rd Year'
  if (norm.includes('final') || norm.includes('be') || norm.includes('4th')) return '4th Year'
  return '2nd Year'
}

function classLabel(c) {
  if (!c) return ''
  return `${c.academic_session} - ${c.year_level} - ${c.department}${c.division ? ` (${c.division})` : ''}`
}

let rowCounter = 1
function createRow(data = {}) {
  rowCounter += 1
  return {
    uid: `row-${Date.now()}-${rowCounter}`,
    name: String(data.name || '').trim(),
    prn: String(data.prn || '').trim().toUpperCase(),
    roll_no: String(data.roll_no || '').trim().toUpperCase(),
    selected: data.selected !== undefined ? Boolean(data.selected) : true,
  }
}

export default function BulkStudentPdfModal({
  open,
  onClose,
  selectedClass = null,
  availableClasses = [],
  actorEmail = '',
  actorRole = 'staff',
  onImported,
}) {
  const fileInputRef = useRef(null)
  const departments = getDepartments()

  const [targetClassId, setTargetClassId] = useState(() => selectedClass?.id || availableClasses[0]?.id || '')
  const [sharedPassword, setSharedPassword] = useState('Student@2026')
  const [showPassword, setShowPassword] = useState(true)
  const [requireFirstLoginReset, setRequireFirstLoginReset] = useState(false)
  const [updateExistingPasswords, setUpdateExistingPasswords] = useState(false)
  const [department, setDepartment] = useState(selectedClass?.department || 'Information Technology')
  const [year, setYear] = useState(mapBatchYearLevel(selectedClass?.year_level))

  const [mode, setMode] = useState('pdf') // 'pdf' | 'paste'
  const [pasteText, setPasteText] = useState('')
  const [fileName, setFileName] = useState('')
  const [pageCount, setPageCount] = useState(0)
  const [parsing, setParsing] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [parseError, setParseError] = useState('')
  const [rows, setRows] = useState([])
  const [rawPreview, setRawPreview] = useState('')
  const [importing, setImporting] = useState(false)
  const [formError, setFormError] = useState('')

  const activeClass = useMemo(() => {
    if (selectedClass) return selectedClass
    return availableClasses.find((c) => String(c.id) === String(targetClassId)) || null
  }, [selectedClass, availableClasses, targetClassId])

  const enrolledPrnSet = useMemo(() => {
    if (!activeClass) return new Set()
    const list = getClassMemberships({ classId: activeClass.id, status: 'Active' })
    return new Set(list.map((m) => String(m.student_prn || '').trim().toUpperCase()))
  }, [activeClass])

  // Compute row validation status dynamically
  const evaluatedRows = useMemo(() => {
    const prnCounts = new Map()
    rows.forEach((r) => {
      const p = String(r.prn || '').trim().toUpperCase()
      if (p) prnCounts.set(p, (prnCounts.get(p) || 0) + 1)
    })

    return rows.map((r) => {
      const cleanName = String(r.name || '').trim()
      const cleanPrn = String(r.prn || '').trim().toUpperCase()
      if (!cleanName || !cleanPrn) {
        return { ...r, status: 'invalid', label: 'Missing Name/PRN' }
      }
      if (!/^[A-Z0-9_-]{4,25}$/.test(cleanPrn)) {
        return { ...r, status: 'invalid', label: 'Invalid PRN' }
      }
      if ((prnCounts.get(cleanPrn) || 0) > 1) {
        return { ...r, status: 'duplicate', label: 'Duplicate PRN' }
      }
      if (enrolledPrnSet.has(cleanPrn)) {
        return { ...r, status: 'enrolled', label: 'Already in Batch' }
      }
      const existing = getStudentById(cleanPrn)
      if (existing) {
        return { ...r, status: 'existing', label: 'Existing (Will Enroll)', existing }
      }
      return { ...r, status: 'new', label: 'New Account' }
    })
  }, [rows, enrolledPrnSet])

  const summary = useMemo(() => {
    const selectedValid = evaluatedRows.filter(
      (r) => r.selected && (r.status === 'new' || r.status === 'existing')
    )
    return {
      total: evaluatedRows.length,
      selectedCount: selectedValid.length,
      newCount: selectedValid.filter((r) => r.status === 'new').length,
      existingCount: selectedValid.filter((r) => r.status === 'existing').length,
      alreadyEnrolledCount: evaluatedRows.filter((r) => r.status === 'enrolled').length,
      issueCount: evaluatedRows.filter((r) => r.status === 'invalid' || r.status === 'duplicate').length,
    }
  }, [evaluatedRows])

  function resetAll() {
    setFileName('')
    setPageCount(0)
    setParseError('')
    setFormError('')
    setRawPreview('')
    setPasteText('')
    setRows([])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleClose() {
    if (importing) return
    resetAll()
    onClose?.()
  }

  function applyParsedRows(parsedList) {
    const nextRows = parsedList.map((entry) => {
      const prn = String(entry.prn || '').trim().toUpperCase()
      const alreadyInBatch = enrolledPrnSet.has(prn)
      return createRow({
        ...entry,
        selected: !alreadyInBatch,
      })
    })
    setRows(nextRows)
  }

  async function handlePdfFile(file) {
    if (!file) return
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!isPdf) {
      setParseError('Please upload a valid PDF (.pdf) file containing student names and PRN numbers.')
      return
    }

    setParsing(true)
    setParseError('')
    setFormError('')
    setRawPreview('')
    setFileName(file.name)

    try {
      const result = await parseStudentsFromPdf(file)
      setPageCount(result.pageCount || 1)
      setRawPreview(result.rawPreview || '')

      if (!result.students || result.students.length === 0) {
        setRows([])
        setParseError(
          'Could not detect student Name and PRN pairs from this PDF. If the PDF is a scanned image, please switch to "Paste List" or add rows manually below.'
        )
      } else {
        applyParsedRows(result.students)
      }
    } catch (err) {
      setRows([])
      setParseError(err?.message || 'Failed to read PDF file. Ensure it is not password-protected.')
    } finally {
      setParsing(false)
    }
  }

  function handleParsePasted() {
    setParseError('')
    setFormError('')
    const parsed = parseStudentText(pasteText)
    if (parsed.length === 0) {
      setParseError('No valid student Name + PRN pairs detected. Example: "IT25OB1016  Anurag Sutar" (one per line).')
      return
    }
    applyParsedRows(parsed)
    setMode('pdf')
  }

  function updateRow(uid, field, value) {
    setRows((prev) =>
      prev.map((row) =>
        row.uid === uid
          ? { ...row, [field]: field === 'prn' ? String(value).toUpperCase() : value }
          : row
      )
    )
  }

  function toggleAll(checked) {
    setRows((prev) =>
      prev.map((r) => {
        const cleanPrn = String(r.prn || '').trim().toUpperCase()
        if (checked && enrolledPrnSet.has(cleanPrn)) return r
        return { ...r, selected: checked }
      })
    )
  }

  function removeRow(uid) {
    setRows((prev) => prev.filter((r) => r.uid !== uid))
  }

  function addBlankRow() {
    setRows((prev) => [...prev, createRow({ name: '', prn: '', selected: true })])
  }

  function handleImport() {
    setFormError('')
    const cleanPass = String(sharedPassword || '').trim()
    if (cleanPass.length < 6) {
      setFormError('Shared password must be at least 6 characters long.')
      return
    }

    const targets = evaluatedRows.filter(
      (r) => r.selected && (r.status === 'new' || r.status === 'existing')
    )
    if (targets.length === 0) {
      setFormError('Select at least one valid new or existing student to import.')
      return
    }

    setImporting(true)
    let createdCount = 0
    let enrolledCount = 0
    let skippedCount = 0
    const failed = []

    try {
      for (const row of targets) {
        const prn = row.prn.trim().toUpperCase()
        const name = row.name.trim()
        try {
          let studentRecord = getStudentById(prn)
          if (!studentRecord) {
            // Keep roll_no unique by defaulting to PRN if omitted or colliding
            const candidateRoll = row.roll_no && !getStudentById(row.roll_no) ? row.roll_no : prn
            const syntheticEmail = `${prn.toLowerCase()}@itvertex.edu`
            studentRecord = saveStudent({
              id: prn,
              roll_no: candidateRoll,
              prn,
              default_prn: prn,
              name,
              email: syntheticEmail,
              personal_email: '',
              password: cleanPass,
              department: activeClass?.department || department,
              year: activeClass ? mapBatchYearLevel(activeClass.year_level) : year,
              status: 'Active',
              is_trial: false,
              is_real: true,
              must_change_password: requireFirstLoginReset,
            })
            createdCount += 1
          } else if (updateExistingPasswords) {
            studentRecord = saveStudent({
              ...studentRecord,
              password: cleanPass,
              must_change_password: requireFirstLoginReset,
            })
          }

          if (activeClass) {
            try {
              enrollStudent(
                {
                  studentPrn: studentRecord.prn || prn,
                  studentName: studentRecord.name || name,
                  studentEmail: studentRecord.email || '',
                  classId: activeClass.id,
                  notes: 'Imported via PDF batch upload',
                },
                actorEmail,
                actorRole
              )
              enrolledCount += 1
            } catch {
              skippedCount += 1
            }
          }
        } catch (err) {
          failed.push(`${prn}: ${err?.message || 'Error'}`)
        }
      }

      addAuditLog({
        actor: actorEmail || actorRole,
        actorRole,
        action: 'bulk_students_imported_pdf',
        targetType: activeClass ? 'academic_class' : 'student',
        targetId: activeClass ? String(activeClass.id) : 'bulk',
        targetLabel: activeClass
          ? `Imported ${createdCount} new & enrolled ${enrolledCount} student(s) in ${classLabel(activeClass)}`
          : `Bulk imported ${createdCount} student account(s)`,
        details: {
          fileName: fileName || 'manual-list',
          createdCount,
          enrolledCount,
          skippedCount,
          failedCount: failed.length,
        },
      })

      onImported?.({
        createdCount,
        enrolledCount,
        skippedCount,
        failed,
        password: cleanPass,
        className: activeClass ? classLabel(activeClass) : '',
      })
      resetAll()
      onClose?.()
    } finally {
      setImporting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="xl"
      title="Bulk Import Students from PDF"
      subtitle={
        activeClass
          ? `Accounts will be created and enrolled directly into ${classLabel(activeClass)}.`
          : 'Upload a PDF containing student names and PRN numbers to create accounts with the same password.'
      }
      actions={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={importing}>
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            loading={importing}
            disabled={importing || summary.selectedCount === 0}
          >
            <Users size={16} />
            {summary.selectedCount > 0
              ? `Create & Enroll ${summary.selectedCount} Student${summary.selectedCount === 1 ? '' : 's'}`
              : 'Import Students'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Password & Batch Options */}
        <div className="grid gap-4 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="bulk-shared-password" className="saas-label">
              Common Password <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative">
              <Lock size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                id="bulk-shared-password"
                type={showPassword ? 'text' : 'password'}
                value={sharedPassword}
                onChange={(e) => {
                  setSharedPassword(e.target.value)
                  setFormError('')
                }}
                placeholder="Min 6 characters"
                className="saas-input pl-9 pr-10 font-mono text-[13px]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#94A3B8] hover:text-[#142B4A] cursor-pointer"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-[#64748B]">
              Assigned to every newly created student account.
            </p>
          </div>

          {!selectedClass && availableClasses.length > 0 ? (
            <div>
              <label htmlFor="bulk-target-batch" className="saas-label">Target Batch</label>
              <select
                id="bulk-target-batch"
                value={targetClassId}
                onChange={(e) => {
                  const id = e.target.value
                  setTargetClassId(id)
                  const match = availableClasses.find((c) => String(c.id) === String(id))
                  if (match) {
                    setDepartment(match.department)
                    setYear(mapBatchYearLevel(match.year_level))
                  }
                }}
                className="saas-select"
              >
                <option value="">No batch (accounts only)</option>
                {availableClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {classLabel(c)}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="bulk-department" className="saas-label">Department</label>
              <select
                id="bulk-department"
                value={activeClass?.department || department}
                disabled={Boolean(activeClass)}
                onChange={(e) => setDepartment(e.target.value)}
                className="saas-select disabled:bg-[#F1F5F9] disabled:text-[#64748B]"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="bulk-year" className="saas-label">Academic Year</label>
            <select
              id="bulk-year"
              value={activeClass ? mapBatchYearLevel(activeClass.year_level) : year}
              disabled={Boolean(activeClass)}
              onChange={(e) => setYear(e.target.value)}
              className="saas-select disabled:bg-[#F1F5F9] disabled:text-[#64748B]"
            >
              {['1st Year', '2nd Year', '3rd Year', '4th Year'].map((yr) => (
                <option key={yr} value={yr}>{yr}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#E2E8F0] pt-3">
            <label className="inline-flex items-center gap-2 text-[12px] font-medium text-[#142B4A] cursor-pointer">
              <input
                type="checkbox"
                checked={requireFirstLoginReset}
                onChange={(e) => setRequireFirstLoginReset(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#2563EB]"
              />
              Require email password change on first login
            </label>
            <label className="inline-flex items-center gap-2 text-[12px] font-medium text-[#142B4A] cursor-pointer">
              <input
                type="checkbox"
                checked={updateExistingPasswords}
                onChange={(e) => setUpdateExistingPasswords(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#2563EB]"
              />
              Also apply this password to existing student accounts being enrolled
            </label>
          </div>
        </div>

        {/* Mode Switch */}
        <div className="inline-flex rounded-[8px] bg-[#F1F5F9] p-1">
          <button
            type="button"
            onClick={() => setMode('pdf')}
            className={`h-8 rounded-[6px] px-3.5 text-[12px] font-semibold transition cursor-pointer ${
              mode === 'pdf' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-[#64748B] hover:text-[#142B4A]'
            }`}
          >
            Upload PDF
          </button>
          <button
            type="button"
            onClick={() => setMode('paste')}
            className={`h-8 rounded-[6px] px-3.5 text-[12px] font-semibold transition cursor-pointer ${
              mode === 'paste' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-[#64748B] hover:text-[#142B4A]'
            }`}
          >
            Paste List (Fallback)
          </button>
        </div>

        {mode === 'pdf' ? (
          <div>
            <input
              ref={fileInputRef}
              id="bulk-pdf-input"
              type="file"
              accept=".pdf,application/pdf"
              className="sr-only"
              onChange={(e) => handlePdfFile(e.target.files?.[0])}
            />
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                handlePdfFile(e.dataTransfer.files?.[0])
              }}
              className={`rounded-[12px] border border-dashed p-6 text-center transition-colors ${
                dragging
                  ? 'border-[#2563EB] bg-[#EFF6FF]'
                  : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#2563EB] hover:bg-[#EFF6FF]/40'
              }`}
            >
              {parsing ? (
                <div className="py-2 space-y-2">
                  <LoaderCircle className="mx-auto animate-spin text-[#2563EB]" size={26} />
                  <p className="text-[13px] font-semibold text-[#142B4A]">Extracting students from {fileName}...</p>
                </div>
              ) : (
                <>
                  <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
                    <FileUp size={22} />
                  </span>
                  <p className="mt-3 text-[14px] font-semibold text-[#142B4A]">
                    {fileName ? `Uploaded: ${fileName} (${pageCount} page${pageCount === 1 ? '' : 's'})` : 'Drop Student List PDF here'}
                  </p>
                  <p className="mt-1 text-[12px] text-[#64748B]">
                    Only Student Name and PRN number are needed (supports table rows in either order).
                  </p>
                  <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                    <label
                      htmlFor="bulk-pdf-input"
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#2563EB]/30 bg-white px-4 text-[13px] font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF]"
                    >
                      <FileText size={15} /> {fileName ? 'Choose Another PDF' : 'Choose PDF File'}
                    </label>
                    <Button variant="secondary" size="sm" onClick={addBlankRow}>
                      <Plus size={14} /> Add Row Manually
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <label htmlFor="bulk-paste-area" className="saas-label">
              Paste one student per line (Name &amp; PRN in any order)
            </label>
            <textarea
              id="bulk-paste-area"
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={'IT25OB1016  Anurag Sutar\nPriya Sharma, IT25OP1018\n1  IT25NT1040  Rahul Patil'}
              className="w-full rounded-[8px] border border-[#E2E8F0] bg-white p-3 font-mono text-[13px] text-[#142B4A] outline-none placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:ring-3 focus:ring-[#2563EB]/12"
            />
            <div className="flex justify-end">
              <Button onClick={handleParsePasted} size="sm">
                Parse List into Preview
              </Button>
            </div>
          </div>
        )}

        {parseError && (
          <div className="rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#B45309] space-y-2">
            <div className="flex items-start gap-2">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>{parseError}</span>
            </div>
            {rawPreview && (
              <details className="pt-1">
                <summary className="cursor-pointer text-[12px] font-semibold">
                  View extracted PDF text preview
                </summary>
                <pre className="mt-2 max-h-32 overflow-auto rounded-[6px] bg-white p-2.5 font-mono text-[11px] text-[#142B4A] border border-[#FDE68A]">
                  {rawPreview}
                </pre>
              </details>
            )}
          </div>
        )}

        {formError && (
          <div role="alert" className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#DC2626]">
            {formError}
          </div>
        )}

        {/* Preview & Edit Table */}
        {evaluatedRows.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 font-semibold text-[#0F9D8A]">
                  <CheckCircle2 size={13} /> {summary.newCount} new
                </span>
                {summary.existingCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-[#EFF6FF] px-2.5 py-1 font-semibold text-[#2563EB]">
                    {summary.existingCount} existing to enroll
                  </span>
                )}
                {summary.alreadyEnrolledCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-2.5 py-1 font-semibold text-[#64748B]">
                    {summary.alreadyEnrolledCount} already in batch
                  </span>
                )}
                {summary.issueCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-[#FEF2F2] px-2.5 py-1 font-semibold text-[#DC2626]">
                    {summary.issueCount} need fix
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={addBlankRow}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                >
                  <Plus size={13} /> Add row
                </button>
                <span className="text-[#CBD5E1]">|</span>
                <button
                  type="button"
                  onClick={() => toggleAll(true)}
                  className="text-[12px] font-semibold text-[#64748B] hover:text-[#142B4A] cursor-pointer"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={() => toggleAll(false)}
                  className="text-[12px] font-semibold text-[#64748B] hover:text-[#142B4A] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="max-h-72 overflow-auto rounded-[10px] border border-[#E2E8F0]">
              <table className="saas-table min-w-[600px]">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className="w-10"></th>
                    <th>Student Name</th>
                    <th>PRN Number</th>
                    <th>Status</th>
                    <th className="w-12 text-right"></th>
                  </tr>
                </thead>
                <tbody>
                  {evaluatedRows.map((row) => (
                    <tr key={row.uid}>
                      <td>
                        <input
                          type="checkbox"
                          checked={row.selected && (row.status === 'new' || row.status === 'existing')}
                          disabled={row.status === 'enrolled' || row.status === 'invalid' || row.status === 'duplicate'}
                          onChange={(e) => updateRow(row.uid, 'selected', e.target.checked)}
                          aria-label={`Select ${row.name || row.prn}`}
                          className="h-4 w-4 rounded border-[#CBD5E1] accent-[#2563EB]"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) => updateRow(row.uid, 'name', e.target.value)}
                          placeholder="Full student name"
                          className="h-9 w-full rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 text-[13px] text-[#142B4A] outline-none focus:border-[#2563EB]"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.prn}
                          onChange={(e) => updateRow(row.uid, 'prn', e.target.value)}
                          placeholder="e.g. IT25OB1016"
                          className="h-9 w-full rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 font-mono text-[13px] uppercase text-[#142B4A] outline-none focus:border-[#2563EB]"
                        />
                      </td>
                      <td>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                            row.status === 'new'
                              ? 'bg-[#ECFDF5] text-[#0F9D8A]'
                              : row.status === 'existing'
                                ? 'bg-[#EFF6FF] text-[#2563EB]'
                                : row.status === 'enrolled'
                                  ? 'bg-[#F1F5F9] text-[#64748B]'
                                  : 'bg-[#FEF2F2] text-[#DC2626]'
                          }`}
                        >
                          {row.label}
                        </span>
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => removeRow(row.uid)}
                          aria-label="Remove row"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
