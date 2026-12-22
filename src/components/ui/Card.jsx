import React from 'react'

export function Card({ children, className = '', padding = 'p-5', hover = false, ...props }) {
  return (
    <div
      className={`bg-surface rounded-xl border border-border ${
        hover ? 'hover:border-border-strong transition-colors duration-150' : ''
      } ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-start justify-between gap-3 mb-4 ${className}`}>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-text-primary tracking-tight">{title}</h3>
        {subtitle ? (
          <p className="text-xs text-text-secondary mt-0.5">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
