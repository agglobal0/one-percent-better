import React from 'react'
import { TrendingUp } from 'lucide-react'

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-11 h-11 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent mb-3.5">
            <TrendingUp className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-text-primary">1% BETTER</h1>
          <p className="text-xs text-text-muted mt-0.5">Become better than yesterday.</p>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-6 sm:p-7 shadow-card">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
            {subtitle ? <p className="text-xs text-text-secondary mt-1">{subtitle}</p> : null}
          </div>
          {children}
        </div>

        <p className="text-center text-[11px] text-text-muted mt-6">
          “Don’t compete with people. Compete with yesterday’s version of yourself.”
        </p>
      </div>
    </div>
  )
}
