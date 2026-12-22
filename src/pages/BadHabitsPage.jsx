import React, { useMemo, useState } from 'react'
import {
  ShieldAlert,
  Plus,
  CheckCircle2,
  Minus,
  Trash2,
  Pencil,
} from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { Card, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { ProgressBar } from '../components/ui/ProgressBar'
import { addDays, getDateRangeKeys, getTodayKey } from '../utils/dateUtils'

const SUGGESTIONS = [
  { title: 'Excessive social media', unit: 'min', daily_limit: 20 },
  { title: 'Unnecessary phone usage', unit: 'pickups', daily_limit: 15 },
  { title: 'Procrastination', unit: 'times', daily_limit: 0 },
  { title: 'Late-night scrolling', unit: 'times', daily_limit: 0 },
]

export function BadHabitsPage() {
  const {
    badHabits,
    badHabitLogs,
    addBadHabit,
    editBadHabit,
    removeBadHabit,
    logBadHabitDay,
  } = useAppData()

  const todayKey = getTodayKey()
  const [selectedDate, setSelectedDate] = useState(todayKey)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [archiveTarget, setArchiveTarget] = useState(null)
  const [archiving, setArchiving] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dailyLimit, setDailyLimit] = useState(0)
  const [unit, setUnit] = useState('times')
  const [saving, setSaving] = useState(false)

  const activeBadHabits = useMemo(
    () => badHabits.filter((b) => !b.is_archived && b.is_active),
    [badHabits]
  )

  const logLookup = useMemo(() => {
    const map = new Map()
    for (const l of badHabitLogs) {
      map.set(`${l.bad_habit_id}:${l.log_date}`, l)
    }
    return map
  }, [badHabitLogs])

  // Weekly & Monthly separate trends (never mixed with positive habit metrics!)
  const trends = useMemo(() => {
    const weekKeys = getDateRangeKeys(addDays(todayKey, -6), todayKey)
    const monthKeys = getDateRangeKeys(addDays(todayKey, -29), todayKey)

    const calcRate = (keys) => {
      let avoidedCount = 0
      let totalPossible = 0
      let occurrences = 0
      for (const bh of activeBadHabits) {
        for (const k of keys) {
          if (k < bh.created_date) continue
          totalPossible += 1
          const log = logLookup.get(`${bh.id}:${k}`)
          if (log?.avoided) avoidedCount += 1
          occurrences += log?.occurrence_count || 0
        }
      }
      return {
        avoidanceRate: totalPossible > 0 ? Math.round((avoidedCount / totalPossible) * 100) : 0,
        avoidedCount,
        totalPossible,
        occurrences,
      }
    }

    return {
      weekly: calcRate(weekKeys),
      monthly: calcRate(monthKeys),
    }
  }, [activeBadHabits, logLookup, todayKey])

  const openModal = (habit = null) => {
    setEditing(habit)
    if (habit) {
      setTitle(habit.title)
      setDescription(habit.description || '')
      setDailyLimit(habit.daily_limit ?? 0)
      setUnit(habit.unit || 'times')
    } else {
      setTitle('')
      setDescription('')
      setDailyLimit(0)
      setUnit('times')
    }
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true)
    try {
      if (editing) {
        await editBadHabit(editing.id, { title, description, daily_limit: dailyLimit, unit })
      } else {
        await addBadHabit({ title, description, daily_limit: dailyLimit, unit })
      }
      setModalOpen(false)
      setEditing(null)
    } finally {
      setSaving(false)
    }
  }

  const handleMarkAvoided = async (bh, currentLog) => {
    const nextAvoided = !currentLog?.avoided
    await logBadHabitDay({
      bad_habit_id: bh.id,
      log_date: selectedDate,
      avoided: nextAvoided,
      occurrence_count: nextAvoided ? 0 : currentLog?.occurrence_count || 0,
      bad_habit_title_snapshot: bh.title,
    })
  }

  const handleOccurrenceChange = async (bh, currentLog, delta) => {
    const nextCount = Math.max(0, (currentLog?.occurrence_count || 0) + delta)
    await logBadHabitDay({
      bad_habit_id: bh.id,
      log_date: selectedDate,
      avoided: nextCount === 0 && (currentLog?.avoided || false),
      occurrence_count: nextCount,
      bad_habit_title_snapshot: bh.title,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Bad Habit Tracker</h1>
          <p className="text-xs text-text-secondary mt-1">
            Reduce friction and track avoidance separately — kept isolated from your positive habit percentages.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <input
            type="date"
            value={selectedDate}
            max={todayKey}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="h-9 px-3 rounded-lg bg-surface border border-border text-xs text-text-primary"
          />
          <Button onClick={() => openModal(null)}>
            <Plus className="w-4 h-4" />
            <span>Track Bad Habit</span>
          </Button>
        </div>
      </div>

      {/* Weekly & Monthly Trends */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <CardHeader
            title="Weekly Avoidance Trend (7 days)"
            subtitle={`${trends.weekly.occurrences} logged occurrence${trends.weekly.occurrences === 1 ? '' : 's'} this week`}
            className="mb-3"
          />
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-text-secondary">Clean / Avoided Days</span>
            <span className="font-semibold text-accent tabular-nums">
              {trends.weekly.avoidanceRate}% ({trends.weekly.avoidedCount}/{trends.weekly.totalPossible})
            </span>
          </div>
          <ProgressBar value={trends.weekly.avoidanceRate} />
        </Card>

        <Card className="p-4">
          <CardHeader
            title="Monthly Avoidance Trend (30 days)"
            subtitle={`${trends.monthly.occurrences} logged occurrence${trends.monthly.occurrences === 1 ? '' : 's'} this month`}
            className="mb-3"
          />
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-text-secondary">Clean / Avoided Days</span>
            <span className="font-semibold text-accent tabular-nums">
              {trends.monthly.avoidanceRate}% ({trends.monthly.avoidedCount}/{trends.monthly.totalPossible})
            </span>
          </div>
          <ProgressBar value={trends.monthly.avoidanceRate} />
        </Card>
      </div>

      {/* Active Bad Habits */}
      {activeBadHabits.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No negative habits tracked yet"
          description="Add a habit you want to reduce or eliminate—like late-night scrolling or procrastination."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <Button
                  key={s.title}
                  size="sm"
                  variant="secondary"
                  onClick={() => addBadHabit(s)}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{s.title}</span>
                </Button>
              ))}
            </div>
          }
        />
      ) : (
        <div className="space-y-3">
          {activeBadHabits.map((bh) => {
            const log = logLookup.get(`${bh.id}:${selectedDate}`)
            const avoided = Boolean(log?.avoided)
            const count = log?.occurrence_count || 0
            const overLimit = bh.daily_limit >= 0 && count > bh.daily_limit

            return (
              <Card key={bh.id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-text-primary">{bh.title}</h3>
                      <span className="px-2 py-0.5 rounded bg-elevated border border-border text-[11px] text-text-muted tabular-nums">
                        Target: ≤ {bh.daily_limit} {bh.unit}/day
                      </span>
                    </div>
                    {bh.description ? (
                      <p className="text-xs text-text-secondary mt-0.5">{bh.description}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <Button
                      size="sm"
                      variant={avoided ? 'primary' : 'secondary'}
                      onClick={() => handleMarkAvoided(bh, log)}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{avoided ? 'Avoided' : 'Mark Avoided'}</span>
                    </Button>

                    <div className="flex items-center gap-1 bg-elevated border border-border rounded-lg p-1">
                      <button
                        type="button"
                        onClick={() => handleOccurrenceChange(bh, log, -1)}
                        className="p-1 rounded hover:bg-subtle text-text-secondary"
                        aria-label="Decrease occurrence"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span
                        className={`px-2 text-xs font-semibold tabular-nums ${
                          overLimit ? 'text-amber-400' : 'text-text-primary'
                        }`}
                      >
                        {count} {bh.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOccurrenceChange(bh, log, 1)}
                        className="p-1 rounded hover:bg-subtle text-text-secondary"
                        aria-label="Increase occurrence"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => openModal(bh)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated"
                      aria-label="Edit bad habit"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setArchiveTarget(bh)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/10"
                      aria-label="Archive bad habit"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        title={editing ? 'Edit Bad Habit Tracker' : 'Track a Habit to Reduce'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Late-night scrolling"
              className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Notes / Trigger</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Keep phone outside bedroom after 10 PM"
              className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Daily Limit</label>
              <input
                type="number"
                min={0}
                value={dailyLimit}
                onChange={(e) => setDailyLimit(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="times, min, pickups..."
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save' : 'Add Tracker'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={async () => {
          setArchiving(true)
          try {
            await removeBadHabit(archiveTarget.id)
            setArchiveTarget(null)
          } finally {
            setArchiving(false)
          }
        }}
        title="Archive this tracker?"
        description={`"${archiveTarget?.title}" will be archived while keeping historical logs intact.`}
        confirmLabel="Archive"
        loading={archiving}
      />
    </div>
  )
}
