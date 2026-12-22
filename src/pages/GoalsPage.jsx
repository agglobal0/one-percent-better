import React, { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Target,
  Pencil,
  Trash2,
  CheckCircle2,
  Calendar,
} from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { ProgressBar } from '../components/ui/ProgressBar'
import { EmptyState } from '../components/ui/EmptyState'
import { formatDisplayDate, getTodayKey } from '../utils/dateUtils'

const TIMEFRAME_LABELS = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  long_term: 'Long-Term',
}

const STATUS_LABELS = {
  not_started: { label: 'Not Started', cls: 'bg-elevated text-text-secondary border-border' },
  in_progress: { label: 'In Progress', cls: 'bg-sky-500/12 text-sky-400 border-sky-500/25' },
  completed: { label: 'Completed', cls: 'bg-accent/15 text-accent border-accent/30' },
  paused: { label: 'Paused', cls: 'bg-amber-500/12 text-amber-400 border-amber-500/25' },
}

export function GoalsPage() {
  const { goals, categories, settings, addGoal, editGoal, removeGoal } = useAppData()
  const [timeframeFilter, setTimeframeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Modal Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [timeframe, setTimeframe] = useState('weekly')
  const [categoryId, setCategoryId] = useState('')
  const [startDate, setStartDate] = useState(getTodayKey())
  const [targetDate, setTargetDate] = useState('')
  const [status, setStatus] = useState('in_progress')
  const [progress, setProgress] = useState(0)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!modalOpen) return
    if (editingGoal) {
      setTitle(editingGoal.title || '')
      setDescription(editingGoal.description || '')
      setTimeframe(editingGoal.timeframe || 'weekly')
      setCategoryId(editingGoal.category_id || '')
      setStartDate(editingGoal.start_date || getTodayKey())
      setTargetDate(editingGoal.target_date || '')
      setStatus(editingGoal.status || 'in_progress')
      setProgress(editingGoal.progress ?? 0)
    } else {
      setTitle('')
      setDescription('')
      setTimeframe('weekly')
      setCategoryId(categories[0]?.id || '')
      setStartDate(getTodayKey())
      setTargetDate('')
      setStatus('in_progress')
      setProgress(0)
    }
  }, [modalOpen, editingGoal, categories])

  const filteredGoals = useMemo(() => {
    return goals.filter((g) => {
      if (timeframeFilter !== 'all' && g.timeframe !== timeframeFilter) return false
      if (statusFilter !== 'all' && g.status !== statusFilter) return false
      return true
    })
  }, [goals, timeframeFilter, statusFilter])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true)
    try {
      const catName =
        categories.find((c) => c.id === categoryId)?.name || 'Personal Growth'
      const payload = {
        title,
        description,
        timeframe,
        category_id: categoryId || null,
        category_name: catName,
        start_date: startDate,
        target_date: targetDate || null,
        status,
        progress: Number(progress),
      }
      if (editingGoal) {
        await editGoal(editingGoal.id, payload)
      } else {
        await addGoal(payload)
      }
      setModalOpen(false)
      setEditingGoal(null)
    } finally {
      setSaving(false)
    }
  }

  const handleProgressChange = async (goal, nextVal) => {
    const num = Math.min(100, Math.max(0, Number(nextVal)))
    await editGoal(goal.id, {
      progress: num,
      status: num === 100 ? 'completed' : goal.status === 'completed' ? 'in_progress' : goal.status,
    })
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await removeGoal(deleteTarget.id)
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Goals</h1>
          <p className="text-xs text-text-secondary mt-1">
            Turn daily habits into weekly, monthly, and long-term milestones.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingGoal(null)
            setModalOpen(true)
          }}
        >
          <Plus className="w-4 h-4" />
          <span>New Goal</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-surface border border-border">
          {[
            { id: 'all', label: 'All Timeframes' },
            { id: 'weekly', label: 'Weekly' },
            { id: 'monthly', label: 'Monthly' },
            { id: 'long_term', label: 'Long-Term' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTimeframeFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                timeframeFilter === tab.id
                  ? 'bg-accent text-neutral-950 font-semibold'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-lg bg-surface border border-border text-xs text-text-primary focus:outline-none focus:border-accent"
        >
          <option value="all">All Statuses</option>
          <option value="in_progress">In Progress</option>
          <option value="not_started">Not Started</option>
          <option value="completed">Completed</option>
          <option value="paused">Paused</option>
        </select>
      </div>

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No goals found"
          description="Set a clear weekly, monthly, or long-term goal to direct your daily 1% improvements."
          action={
            <Button
              onClick={() => {
                setEditingGoal(null)
                setModalOpen(true)
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Create Goal</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGoals.map((goal) => {
            const st = STATUS_LABELS[goal.status] || STATUS_LABELS.in_progress
            return (
              <Card key={goal.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-elevated border border-border text-[11px] font-medium text-text-secondary">
                        {TIMEFRAME_LABELS[goal.timeframe] || 'Goal'}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md border text-[11px] font-medium ${st.cls}`}>
                        {st.label}
                      </span>
                      {goal.category_name ? (
                        <span className="px-2 py-0.5 rounded-md bg-elevated text-[11px] text-text-muted">
                          {goal.category_name}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGoal(goal)
                          setModalOpen(true)
                        }}
                        className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated"
                        aria-label="Edit goal"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(goal)}
                        className="p-1.5 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/10"
                        aria-label="Delete goal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-text-primary">{goal.title}</h3>
                    {goal.description ? (
                      <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                        {goal.description}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-secondary">Progress</span>
                    <span className="font-semibold text-text-primary tabular-nums">
                      {goal.progress}%
                    </span>
                  </div>
                  <ProgressBar value={goal.progress} height="h-2" />

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={goal.progress}
                      onChange={(e) => handleProgressChange(goal, e.target.value)}
                      className="flex-1 accent-[#22C55E] cursor-pointer"
                      aria-label={`Progress for ${goal.title}`}
                    />
                    {goal.status !== 'completed' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleProgressChange(goal, 100)}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                        <span>Complete</span>
                      </Button>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Start: {formatDisplayDate(goal.start_date, settings?.date_format)}
                    </span>
                    {goal.target_date ? (
                      <span>
                        Target: {formatDisplayDate(goal.target_date, settings?.date_format)}
                      </span>
                    ) : null}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Goal Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingGoal(null)
        }}
        title={editingGoal ? 'Edit Goal' : 'Create Goal'}
        subtitle="Define measurable outcomes and target dates."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Complete 12 coding projects or read 4 books"
              className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key milestones and why this matters..."
              className="w-full px-3 py-2 rounded-lg bg-elevated border border-border text-sm text-text-primary resize-none focus:outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Timeframe</label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              >
                <option value="weekly">Weekly Goal</option>
                <option value="monthly">Monthly Goal</option>
                <option value="long_term">Long-Term Personal Goal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              >
                <option value="">General Growth</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Target Date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="paused">Paused</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Progress ({progress}%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingGoal ? 'Save Goal' : 'Create Goal'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete this goal?"
        description={`"${deleteTarget?.title}" will be permanently removed.`}
        confirmLabel="Delete Goal"
        loading={deleting}
      />
    </div>
  )
}
