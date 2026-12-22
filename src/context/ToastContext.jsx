import React, { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, AlertCircle, Info, Bell, X } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    ({ title, description = '', type = 'info', duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-4), { id, title, description, type }])
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration)
      }
      return id
    },
    [removeToast]
  )

  const toast = {
    success: (title, description) => showToast({ title, description, type: 'success' }),
    error: (title, description) => showToast({ title, description, type: 'error', duration: 5500 }),
    info: (title, description) => showToast({ title, description, type: 'info' }),
    reminder: (title, description) => showToast({ title, description, type: 'reminder', duration: 7000 }),
  }

  return (
    <ToastContext.Provider value={{ toast, removeToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0 pointer-events-none"
      >
        {toasts.map((t) => {
          const iconMap = {
            success: <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />,
            error: <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />,
            reminder: <Bell className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />,
            info: <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />,
          }
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex items-start gap-3 rounded-xl bg-surface border border-border-strong p-3.5 shadow-popover transition-all"
            >
              {iconMap[t.type] || iconMap.info}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-primary leading-snug">{t.title}</p>
                {t.description ? (
                  <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">{t.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="text-text-muted hover:text-text-primary transition-colors p-0.5 rounded"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx.toast
}
