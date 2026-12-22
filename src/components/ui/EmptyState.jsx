import React from 'react'

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-xl border border-dashed border-border-strong bg-surface/50">
      {Icon ? (
        <div className="w-11 h-11 rounded-xl bg-elevated border border-border flex items-center justify-center text-accent mb-3.5">
          <Icon className="w-5 h-5" />
        </div>
      ) : null}
      <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
      {description ? (
        <p className="text-xs text-text-secondary max-w-sm mt-1.5 leading-relaxed">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
