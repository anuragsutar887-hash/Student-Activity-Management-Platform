import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll.js'

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

export default function Modal({ open, onClose, title, subtitle, children, actions, size = 'md' }) {
  useLockBodyScroll(Boolean(open))

  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.()
      }}
      className="modal-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#142B4A]/50 p-4 backdrop-blur-[2px]"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`modal-panel-enter my-auto w-full ${SIZE_CLASSES[size] || SIZE_CLASSES.md} max-h-[90dvh] overflow-y-auto rounded-[16px] border border-[#E2E8F0] bg-white p-5 sm:p-6 text-[#142B4A] shadow-[0_12px_40px_rgba(20,43,74,0.15)]`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div className="min-w-0">
            <h2 id="modal-title" className="font-heading text-[18px] font-semibold leading-snug text-[#142B4A]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-[13px] text-[#64748B]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#142B4A] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-5 text-[14px] text-[#142B4A]">{children}</div>
        {actions && (
          <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            {actions}
          </div>
        )}
      </section>
    </div>,
    document.body
  )
}
