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
    body { font-family: Georgia, serif; background: #F5F7FB; padding: 40px; display: flex; justify-content: center; }
    .cert { width: 800px; padding: 50px; background: #fff; border: 10px double #142B4A; text-align: center; border-radius: 8px; }
    .header { font-family: Inter, sans-serif; font-size: 13px; letter-spacing: 3px; color: #2563EB; font-weight: bold; text-transform: uppercase; margin-bottom: 18px; }
    .title { font-size: 32px; color: #142B4A; font-weight: 700; margin-bottom: 10px; }
    .name { font-size: 28px; color: #142B4A; font-weight: bold; border-bottom: 2px solid #2563EB; display: inline-block; padding: 0 30px 6px; margin: 15px 0; }
    .details { font-family: Inter, sans-serif; font-size: 15px; line-height: 1.8; color: #334155; margin: 24px auto; max-width: 650px; }
    .footer { margin-top: 48px; display: flex; justify-content: space-between; align-items: flex-end; padding: 0 40px; font-family: Inter, sans-serif; }
    .sign-box { text-align: center; }
    .sign-line { width: 180px; border-top: 1px solid #94A3B8; margin-bottom: 8px; }
    .stamp { display: inline-block; border: 2px solid ${status === 'Verified' ? '#0F9D8A' : '#F59E0B'}; color: ${status === 'Verified' ? '#0F9D8A' : '#B45309'}; padding: 6px 14px; font-weight: bold; letter-spacing: 2px; border-radius: 6px; }
  </style>
</head>
<body>
  <div class="cert">
    <div class="header">ITVERTEX &bull; Department of Information Technology</div>
    <div class="title">Certificate of Achievement</div>
    <p>This is to certify that</p>
    <div class="name">${studentName}</div>
    <p style="font-size:13px;color:#64748B;font-family:Inter,sans-serif;">Roll No: ${rollNo} &bull; Dept: ${department}</p>
    <div class="details">
      has participated in <strong>${activityName}</strong>, organized by <strong>${organizer}</strong> (${level} &bull; ${category}) on <strong>${date}</strong>.<br><br>
      Achievement: <strong style="color:#2563EB;">${achievement}</strong>
    </div>
    <div class="footer">
      <div class="sign-box"><div class="sign-line"></div><p style="font-size:13px;font-weight:bold;color:#142B4A;margin:0;">${verifiedBy}</p><p style="font-size:11px;color:#64748B;margin:2px 0 0;">Coordinator</p></div>
      <div class="stamp">${status === 'Verified' ? 'VERIFIED' : status.toUpperCase()}</div>
      <div class="sign-box"><div class="sign-line"></div><p style="font-size:13px;font-weight:bold;color:#142B4A;margin:0;">Administration</p><p style="font-size:11px;color:#64748B;margin:2px 0 0;">ITVERTEX</p></div>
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
      className="modal-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center bg-[#142B4A]/55 p-3 sm:p-6 backdrop-blur-[2px]"
    >
      <div className="modal-panel-enter flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white shadow-[0_12px_40px_rgba(20,43,74,0.18)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#2563EB]">
              <Award size={20} />
            </span>
            <div className="min-w-0">
              <h2 id="cert-dialog-title" className="truncate font-heading text-[16px] font-semibold text-[#142B4A]">
                {activityName}
              </h2>
              <p className="truncate text-[12px] text-[#64748B]">
                {studentName} &bull; {rollNo}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close certificate dialog"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#142B4A] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-4">
          {!isUnlocked ? (
            <div className="rounded-[12px] border border-[#FDE68A] bg-[#FFFBEB] p-8 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#F59E0B] shadow-xs">
                <Lock size={22} />
              </span>
              <h3 className="mt-4 font-heading text-[16px] font-semibold text-[#142B4A]">Certificate Locked</h3>
              <p className="mt-1.5 text-[13px] text-[#B45309]">Pending {authorityLabel} approval.</p>
            </div>
          ) : (
            <>
              {hasUploadedFile ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[12px] font-medium text-[#64748B]">
                    <FileUp size={14} className="shrink-0 text-[#2563EB]" />
                    <span className="truncate">{activity.certificate}</span>
                  </div>
                  {isImage && (
                    <div className="flex items-center justify-center overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-2">
                      <img src={certData} alt={`Certificate for ${activityName}`} className="max-h-[55dvh] w-auto max-w-full rounded-[8px] object-contain" />
                    </div>
                  )}
                  {isPdf && (
                    <div className="overflow-hidden rounded-[12px] border border-[#E2E8F0]">
                      <iframe src={certData} title={`Certificate PDF for ${activityName}`} className="h-[55dvh] w-full border-0" />
                    </div>
                  )}
                  {!isImage && !isPdf && (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-[12px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] py-10 text-center">
                      <FileUp size={28} className="text-[#2563EB]" />
                      <p className="text-[14px] font-semibold text-[#142B4A]">{activity.certificate}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-[12px] border-4 border-double border-[#142B4A]/40 bg-white p-6 sm:p-8 text-[#142B4A]">
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.04]">
                    <ShieldCheck size={220} className="text-[#142B4A]" />
                  </div>
                  <div className="relative z-10 text-center">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#2563EB]">
                      ITVERTEX &bull; Department of IT
                    </p>
                    <h3 className="mt-2 font-heading text-[24px] sm:text-[28px] font-bold text-[#142B4A]">
                      Certificate of Achievement
                    </h3>
                    <div className="my-5">
                      <p className="inline-block border-b-2 border-[#2563EB] px-6 pb-1 font-heading text-[22px] sm:text-[26px] font-bold text-[#142B4A]">
                        {studentName}
                      </p>
                      <p className="mt-2 text-[12px] text-[#64748B]">
                        {rollNo} &bull; {department}
                      </p>
                    </div>
                    <p className="mx-auto max-w-xl text-[13px] sm:text-[14px] leading-relaxed text-[#475569]">
                      <strong className="text-[#142B4A]">{activityName}</strong> &bull; {date} &bull; {organizer} &bull; {level} ({category})
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#EFF6FF] px-4 py-1.5 text-[13px] font-semibold text-[#2563EB]">
                      <Award size={15} /> {achievement}
                    </div>
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-4 text-left">
                      <div>
                        <p className="text-[13px] font-semibold text-[#142B4A]">{verifiedBy}</p>
                        <p className="text-[11px] text-[#64748B]">{verifiedAt}</p>
                      </div>
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
                          status === 'Verified'
                            ? 'bg-[#ECFDF5] text-[#0F9D8A]'
                            : status === 'Rejected'
                              ? 'bg-[#FEF2F2] text-[#DC2626]'
                              : 'bg-[#FFFBEB] text-[#B45309]'
                        }`}
                      >
                        {status === 'Verified' ? <CheckCircle2 size={14} /> : status === 'Rejected' ? <XCircle size={14} /> : <Clock3 size={14} />}
                        {status}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[12px] text-[#64748B]">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <span><strong className="text-[#142B4A]">Student:</strong> {studentName}</span>
                  <span><strong className="text-[#142B4A]">Roll:</strong> {rollNo}</span>
                  <span><strong className="text-[#142B4A]">Level:</strong> {level}</span>
                  <span><strong className="text-[#142B4A]">Status:</strong> {status}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-white px-5 py-3.5">
          <div className="flex items-center gap-2 text-[12px] text-[#64748B] min-w-0">
            <FileCheck size={15} className="shrink-0 text-[#2563EB]" />
            <span className="truncate">{activity.certificate || 'System Generated Certificate'}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="secondary" onClick={onClose}>Close</Button>
            {isUnlocked && (
              <Button onClick={handleDownload}>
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
