import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Award, CheckCircle2, Clock3, Download, FileCheck, FileUp, Lock, ShieldCheck, X, XCircle } from 'lucide-react'
import Button from '../ui/Button.jsx'
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll.js'

export default function CertificateModal({ open, onClose, activity, allowUnapprovedReview = false }) {
  const isVisible = Boolean(open && activity)
  useLockBodyScroll(isVisible)

  useEffect(() => {
    if (!isVisible) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isVisible, onClose])

  if (!isVisible) return null

  const studentName = activity.student_name || 'Student'
  const activityName = activity.name || 'Student Activity'
  const category = activity.category || 'Technical'
  const level = activity.level || 'National'
  const organizer = activity.organizer || 'College Institution'
  const achievement = activity.achievement || 'Participant'
  const date = activity.date || new Date().toISOString().slice(0, 10)
  const status = activity.status || 'Pending'
  const verifiedBy = activity.verified_by || 'Batch Coordinator'
  const verifiedAt = activity.verified_at || date
  const rollNo = activity.roll_no || `ID-${activity.student_id}`
  const department = activity.department || 'Information Technology'

  const certData = activity.certificate_data || ''
  const hasUploadedFile = Boolean(certData)
  const isImage = certData.startsWith('data:image/')
  const isPdf = certData.startsWith('data:application/pdf')
  const isUnlocked = status === 'Verified' || allowUnapprovedReview
  const authorityLabel =
    String(activity.submitter_role || '').toLowerCase() === 'staff' ||
    String(activity.approval_authority || '').toLowerCase() === 'admin'
      ? 'Administrator'
      : 'Batch Staff Coordinator'

  function handleDownload() {
    if (!isUnlocked) return
    if (hasUploadedFile) {
      const anchor = document.createElement('a')
      anchor.href = certData
      anchor.download = activity.certificate || `${studentName.toLowerCase().replaceAll(' ', '-')}-certificate`
      anchor.click()
      return
    }

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Certificate - ${activityName}</title>
  <style>
    body { font-family: 'Times New Roman', serif; background: #f8fafc; padding: 40px; display: flex; justify-content: center; }
    .cert { width: 800px; padding: 50px; background: #fff; border: 12px double #1e1b4b; text-align: center; box-shadow: 0 4px 20px rgba(0,0,0,0.1); border-radius: 8px; }
    .header { font-size: 14px; letter-spacing: 3px; color: #4338ca; font-weight: bold; text-transform: uppercase; margin-bottom: 20px; }
    .title { font-size: 34px; color: #1e1b4b; font-weight: 700; margin-bottom: 10px; }
    .sub { font-size: 16px; color: #64748b; margin-bottom: 30px; font-style: italic; }
    .name { font-size: 28px; color: #312e81; font-weight: bold; border-bottom: 2px solid #c7d2fe; display: inline-block; padding: 0 30px 6px; margin: 15px 0; }
    .details { font-size: 16px; line-height: 1.8; color: #334155; margin: 25px auto; max-width: 650px; }
    .highlight { font-weight: bold; color: #1e1b4b; }
    .footer { margin-top: 50px; display: flex; justify-content: space-between; align-items: flex-end; padding: 0 40px; }
    .sign-box { text-align: center; }
    .sign-line { width: 180px; border-top: 1px solid #94a3b8; margin-bottom: 8px; }
    .stamp { display: inline-block; border: 3px solid ${status === 'Verified' ? '#059669' : '#d97706'}; color: ${status === 'Verified' ? '#059669' : '#d97706'}; padding: 8px 16px; font-weight: bold; letter-spacing: 2px; text-transform: uppercase; border-radius: 6px; transform: rotate(-5deg); }
  </style>
</head>
<body>
  <div class="cert">
    <div class="header">IT VERTEX</div>
    <div class="title">Certificate of Achievement</div>
    <p>This is to certify that</p>
    <div class="name">${studentName}</div>
    <p style="font-size: 14px; color: #64748b;">Roll No: ${rollNo} · Dept: ${department}</p>
    <div class="details">
      has participated in <span class="highlight">${activityName}</span>,
      organized by <span class="highlight">${organizer}</span> (${level} · ${category}) on <span class="highlight">${date}</span>.
      <br><br>
      Achievement: <span class="highlight" style="color: #4338ca;">${achievement}</span>
    </div>
    <div class="footer">
      <div class="sign-box">
        <div class="sign-line"></div>
        <p style="font-size: 13px; font-weight: bold; color: #1e1b4b;">${verifiedBy}</p>
        <p style="font-size: 11px; color: #64748b;">Coordinator</p>
      </div>
      <div>
        <div class="stamp">${status === 'Verified' ? 'VERIFIED' : status.toUpperCase()}</div>
      </div>
      <div class="sign-box">
        <div class="sign-line"></div>
        <p style="font-size: 13px; font-weight: bold; color: #1e1b4b;">Administration</p>
        <p style="font-size: 11px; color: #64748b;">IT VERTEX</p>
      </div>
    </div>
  </div>
</body>
</html>`

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${studentName.toLowerCase().replaceAll(' ', '-')}-${activityName.toLowerCase().replaceAll(' ', '-')}-certificate.html`
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-dialog-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-3 sm:p-6 backdrop-blur-xs"
    >
      <div className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl text-slate-900 dark:text-slate-100">
        {/* Fixed Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
              <Award size={18} />
            </span>
            <div className="min-w-0">
              <h2 id="cert-dialog-title" className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base truncate">
                {activityName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {studentName} &bull; {rollNo}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close certificate dialog"
            onClick={onClose}
            className="shrink-0 rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {!isUnlocked ? (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-8 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
                <Lock size={22} />
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-slate-100">
                Certificate Locked
              </h3>
              <p className="mt-2 mx-auto max-w-md text-xs text-slate-600 dark:text-slate-400">
                Pending {authorityLabel} approval.
              </p>
            </div>
          ) : (
            <>
              {hasUploadedFile ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <FileUp size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="truncate">{activity.certificate}</span>
                  </div>

                  {isImage && (
                    <div className="flex items-center justify-center overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-2">
                      <img
                        src={certData}
                        alt={`Certificate for ${activityName}`}
                        className="max-h-[55dvh] w-auto max-w-full rounded-xl object-contain"
                      />
                    </div>
                  )}

                  {isPdf && (
                    <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                      <iframe
                        src={certData}
                        title={`Certificate PDF for ${activityName}`}
                        className="h-[55dvh] w-full border-0"
                      />
                    </div>
                  )}

                  {!isImage && !isPdf && (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 py-10 text-center">
                      <FileUp size={28} className="text-indigo-600" />
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{activity.certificate}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-2xl border-4 border-double border-indigo-900/40 bg-gradient-to-br from-amber-50/30 via-white to-indigo-50/30 p-5 sm:p-8 text-slate-900">
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-5">
                    <ShieldCheck size={240} className="text-indigo-950" />
                  </div>

                  <div className="relative z-10 text-center">
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-indigo-700">IT VERTEX</p>
                    <h3 className="mt-2 text-xl sm:text-3xl font-extrabold text-slate-900 font-serif">
                      Certificate of Achievement
                    </h3>

                    <div className="my-5">
                      <p className="mt-1 inline-block border-b-2 border-indigo-300 px-6 pb-1 text-xl sm:text-2xl font-bold text-indigo-950 font-serif">
                        {studentName}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        {rollNo} &bull; {department}
                      </p>
                    </div>

                    <p className="mx-auto max-w-xl text-xs sm:text-sm leading-relaxed text-slate-700">
                      <span className="font-bold text-slate-950">{activityName}</span> &bull; {date} &bull; {organizer} &bull; {level} ({category})
                    </p>

                    <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white/90 px-4 py-2 shadow-xs">
                      <Award size={16} className="text-amber-600" />
                      <span className="text-xs sm:text-sm font-bold text-indigo-950">{achievement}</span>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/70 pt-4 text-left">
                      <div>
                        <p className="text-xs font-semibold text-slate-800">{verifiedBy}</p>
                        <p className="text-[10px] text-slate-500">{verifiedAt}</p>
                      </div>
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-xs font-bold uppercase ${
                          status === 'Verified'
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                            : status === 'Rejected'
                              ? 'border-rose-600 bg-rose-50 text-rose-700'
                              : 'border-amber-600 bg-amber-50 text-amber-700'
                        }`}
                      >
                        {status === 'Verified' ? <CheckCircle2 size={14} /> : status === 'Rejected' ? <XCircle size={14} /> : <Clock3 size={14} />}
                        {status}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <span><strong>Name:</strong> {studentName}</span>
                  <span><strong>Roll:</strong> {rollNo}</span>
                  <span><strong>Level:</strong> {level}</span>
                  <span><strong>Status:</strong> {status}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Fixed Modal Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 px-4 py-3 sm:px-6 sm:py-4 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
            <FileCheck size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span className="truncate">{activity.certificate || 'System Certificate'}</span>
          </div>
          <div className="flex gap-2 ml-auto">
            <Button variant="secondary" onClick={onClose}>Close</Button>
            {isUnlocked && (
              <Button onClick={handleDownload} className="gap-1.5">
                <Download size={15} /> Download
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
