import { createContext, useCallback, useContext, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'

const ToastContext = createContext({
  showToast: () => {},
  success: () => {},
  error: () => {},
  warning: () => {},
  info: () => {},
})

const TOAST_STYLES = {
  success: {
    container: 'border-[#0F9D8A]/30 bg-[#ECFDF5] text-[#0b6f62]',
    icon: 'text-[#0F9D8A]',
    Icon: CheckCircle2,
  },
  error: {
    container: 'border-[#DC2626]/30 bg-[#FEF2F2] text-[#991b1b]',
    icon: 'text-[#DC2626]',
    Icon: XCircle,
  },
  warning: {
    container: 'border-[#F59E0B]/35 bg-[#FFFBEB] text-[#B45309]',
    icon: 'text-[#F59E0B]',
    Icon: AlertTriangle,
  },
  info: {
    container: 'border-[#2563EB]/30 bg-[#EFF6FF] text-[#1D4ED8]',
    icon: 'text-[#2563EB]',
    Icon: Info,
  },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback((message, variant = 'info', duration = 4000) => {
    if (!message) return
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    setToasts((prev) => [...prev.slice(-3), { id, message, variant }])
    if (duration > 0) {
      window.setTimeout(() => removeToast(id), duration)
    }
  }, [removeToast])

  const value = {
    showToast,
    success: (msg, duration) => showToast(msg, 'success', duration),
    error: (msg, duration) => showToast(msg, 'error', duration),
    warning: (msg, duration) => showToast(msg, 'warning', duration),
    info: (msg, duration) => showToast(msg, 'info', duration),
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-4 top-20 z-[120] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2.5 no-print"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.variant] || TOAST_STYLES.info
          const Icon = style.Icon
          return (
            <div
              key={toast.id}
              role="status"
              className={`toast-enter pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] font-medium shadow-[0_8px_24px_rgba(20,43,74,0.10)] ${style.container}`}
            >
              <Icon size={17} className={`mt-0.5 shrink-0 ${style.icon}`} />
              <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded-md p-0.5 opacity-70 transition hover:opacity-100"
              >
                <X size={14} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext)
}
