import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll.js'

export default function Modal({ open, onClose, title, children, actions }) {
  useLockBodyScroll(Boolean(open))

  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(event) { if (event.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.() }}
      className="modal-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="modal-panel-enter my-auto w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-[#232940] bg-white dark:bg-[#111420] p-5 shadow-2xl sm:p-6 text-slate-900 dark:text-slate-100"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-[#1f2538] pb-3.5">
          <h2 id="modal-title" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1b2034] hover:text-slate-600 dark:hover:text-slate-200 transition"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-4 text-slate-700 dark:text-slate-300">{children}</div>
        {actions && (
          <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-slate-100 dark:border-[#1f2538] pt-4">
            {actions}
          </div>
        )}
      </section>
    </div>,
    document.body
  )
}
