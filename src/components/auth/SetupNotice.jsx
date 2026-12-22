import React from 'react'
import { AlertTriangle, Terminal } from 'lucide-react'
import { Card } from '../ui/Card'

export function SetupNotice() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <Card className="max-w-lg w-full p-6 border-border-strong">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-text-primary">Supabase Configuration Required</h1>
            <p className="text-xs text-text-secondary">Connect your Supabase project to enable authentication and sync</p>
          </div>
        </div>
        <p className="text-sm text-text-secondary leading-relaxed mb-4">
          Add your public Supabase credentials to a <code className="px-1.5 py-0.5 rounded bg-elevated text-text-primary text-xs">.env</code> file in the project root, then restart the development server.
        </p>
        <div className="rounded-xl bg-canvas border border-border p-3.5 font-mono text-xs text-text-secondary space-y-1 mb-4">
          <div className="flex items-center gap-2 text-text-muted mb-1">
            <Terminal className="w-3.5 h-3.5" />
            <span>.env</span>
          </div>
          <p className="text-accent">VITE_SUPABASE_URL=https://your-project-id.supabase.co</p>
          <p className="text-accent">VITE_SUPABASE_ANON_KEY=your-anon-publishable-key</p>
        </div>
        <p className="text-xs text-text-muted leading-relaxed">
          Also run <code className="text-text-secondary">supabase/migrations/001_initial_schema.sql</code> inside your Supabase SQL Editor to create all tables and Row Level Security policies.
        </p>
      </Card>
    </div>
  )
}
