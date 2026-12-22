import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  FolderCog,
  Search,
  CheckCircle2,
  History,
  Sparkles,
} from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ProgressBar } from '../components/ui/ProgressBar'
import { EmptyState } from '../components/ui/EmptyState'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { HabitCard } from '../components/habits/HabitCard'
import { HabitFormModal } from '../components/habits/HabitFormModal'
import { CategoryManagerModal } from '../components/habits/CategoryManagerModal'
import {
  addDays,
  formatDisplayDate,
  getTodayKey,
  isFutureDate,
} from '../utils/dateUtils'
import { getDayStats, isHabitScheduledOnDate } from '../utils/habitAnalytics'

export function DailyTrackerPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const todayKey = getTodayKey()
  const paramDate = searchParams.get('date')
  const [selectedDate, setSelectedDate] = useState(
    paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate) ? paramDate : todayKey
  )

  useEffect(() => {
    if (paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)) {
      setSelectedDate(paramDate)
    }
  }, [paramDate])

  const {
    categories,
    habits,
    completionLookup,
    settings,
    toggleHabit,
    addHabit,
    editHabit,
    removeHabit,
    reorderHabitList,
    addCategory,
    editCategory,
    removeCategory,
  } = useAppData()

  const [selectedCategoryId, setSelectedCategoryId] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showInactive, setShowInactive] = useState(false)

  const [habitModalOpen, setHabitModalOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState(null)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [archiveTarget, setArchiveTarget] = useState(null)
  const [archiving, setArchiving] = useState(false)

  const isToday = selectedDate === todayKey
  const isFuture = isFutureDate(selectedDate, todayKey)

  const changeDate = (nextKey) => {
    setSelectedDate(nextKey)
    setSearchParams(nextKey === todayKey ? {} : { date: nextKey })
  }

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  )

  const dayStats = useMemo(
    () => getDayStats(selectedDate, habits, completionLookup, todayKey),
    [selectedDate, habits, completionLookup, todayKey]
  )

  // Non-archived habits sorted by sort_order
  const nonArchivedHabits = useMemo(
    () =>
      habits
        .filter((h) => !h.is_archived)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    [habits]
  )

  // Filter habits visible for the selected date & filters
  const visibleHabits = useMemo(() => {
    return nonArchivedHabits.filter((h) => {
      if (selectedCategoryId !== 'all' && h.category_id !== selectedCategoryId) {
        return false
      }
      if (
        searchQuery.trim() &&
        !h.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
      ) {
        return false
      }
      if (showInactive) {
        return true
      }
      // On today or future: show active habits scheduled on that date (or if inactive only when showInactive is on)
      if (selectedDate >= todayKey) {
        return h.is_active && isHabitScheduledOnDate(h, selectedDate)
      }
      // On historical dates: show habits that were scheduled on that date OR have a completion on that date
      const wasCompleted = dayStats.completedMap.has(h.id)
      return isHabitScheduledOnDate(h, selectedDate) || wasCompleted
    })
  }, [
    nonArchivedHabits,
    selectedCategoryId,
    searchQuery,
    showInactive,
    selectedDate,
    todayKey,
    dayStats.completedMap,
  ])

  const handleSaveHabit = async (payload) => {
    if (editingHabit) {
      await editHabit(editingHabit.id, payload)
    } else {
      await addHabit(payload)
    }
  }

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return
    setArchiving(true)
    try {
      await removeHabit(archiveTarget)
      setArchiveTarget(null)
    } finally {
      setArchiving(false)
    }
  }

  const handleMove = async (habit, direction) => {
    const idx = nonArchivedHabits.findIndex((h) => h.id === habit.id)
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (idx < 0 || swapIdx < 0 || swapIdx >= nonArchivedHabits.length) return
    const nextList = [...nonArchivedHabits]
    const [item] = nextList.splice(idx, 1)
    nextList.splice(swapIdx, 0, item)
    await reorderHabitList(nextList)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Daily Tracker</h1>
          <p className="text-xs text-text-secondary mt-1">
            Check off your habits, customize routines, and preserve every day’s progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="md" onClick={() => setCategoryModalOpen(true)}>
            <FolderCog className="w-4 h-4" />
            <span>Categories</span>
          </Button>
          <Button
            size="md"
            onClick={() => {
              setEditingHabit(null)
              setHabitModalOpen(true)
            }}
          >
            <Plus className="w-4 h-4" />
            <span>Add Habit</span>
          </Button>
        </div>
      </div>

      {/* Date Navigator & Daily Progress */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => changeDate(addDays(selectedDate, -1))}
              className="p-2 rounded-lg bg-elevated border border-border hover:border-border-strong text-text-secondary hover:text-text-primary"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && changeDate(e.target.value)}
              className="h-9 px-3 rounded-lg bg-elevated border border-border text-sm font-medium text-text-primary focus:outline-none focus:border-accent"
            />

            <button
              type="button"
              onClick={() => changeDate(addDays(selectedDate, 1))}
              className="p-2 rounded-lg bg-elevated border border-border hover:border-border-strong text-text-secondary hover:text-text-primary"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {!isToday ? (
              <Button size="sm" variant="secondary" onClick={() => changeDate(todayKey)}>
                Today
              </Button>
            ) : (
              <span className="px-2.5 py-1 rounded-md bg-accent/12 border border-accent/25 text-xs font-medium text-accent">
                Today
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-sm">
            <span className="text-text-secondary text-xs">
              {formatDisplayDate(selectedDate, settings?.date_format)}
            </span>
            <span className="font-bold text-text-primary tabular-nums">
              {dayStats.totalCompleted} / {dayStats.totalScheduled} ({dayStats.percentage}%)
            </span>
          </div>
        </div>

        <ProgressBar value={dayStats.percentage} height="h-2" />

        {isFuture ? (
          <div className="p-3 rounded-lg bg-elevated border border-border text-xs text-text-secondary">
            Viewing scheduled preview for a future date. Future days cannot be checked off early or counted as missed.
          </div>
        ) : dayStats.totalScheduled > 0 && dayStats.percentage === 100 ? (
          <div className="flex items-center gap-2 text-xs font-medium text-accent">
            <CheckCircle2 className="w-4 h-4" />
            <span>Every scheduled habit for this date is complete!</span>
          </div>
        ) : null}
      </Card>

      {/* Filters Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
              selectedCategoryId === 'all'
                ? 'bg-accent/15 border-accent/35 text-accent'
                : 'bg-surface border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                selectedCategoryId === cat.id
                  ? 'bg-elevated border-border-strong text-text-primary'
                  : 'bg-surface border-border text-text-secondary hover:text-text-primary'
              }`}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter habits..."
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-surface border border-border text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="accent-[#22C55E]"
            />
            Show paused / all
          </label>
        </div>
      </div>

      {/* Habit List */}
      {visibleHabits.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title={nonArchivedHabits.length === 0 ? 'No habits yet' : 'No matching habits for this view'}
          description={
            nonArchivedHabits.length === 0
              ? 'Create your first habit to start tracking daily 1% improvements.'
              : 'Try clearing the category/search filter or toggle "Show paused / all" to manage unscheduled habits.'
          }
          action={
            <Button
              onClick={() => {
                setEditingHabit(null)
                setHabitModalOpen(true)
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Create Habit</span>
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {visibleHabits.map((habit) => {
            const globalIdx = nonArchivedHabits.findIndex((h) => h.id === habit.id)
            const completed = dayStats.completedMap.has(habit.id)
            const cat = categoryMap.get(habit.category_id)
            return (
              <HabitCard
                key={habit.id}
                habit={habit}
                category={cat}
                completed={completed}
                disabledToggle={isFuture}
                onToggle={(h) => toggleHabit(h, selectedDate)}
                onEdit={(h) => {
                  setEditingHabit(h)
                  setHabitModalOpen(true)
                }}
                onArchive={(h) => setArchiveTarget(h)}
                onToggleActive={(h) => editHabit(h.id, { is_active: !h.is_active })}
                onMoveUp={() => handleMove(habit, 'up')}
                onMoveDown={() => handleMove(habit, 'down')}
                isFirst={globalIdx === 0}
                isLast={globalIdx === nonArchivedHabits.length - 1}
              />
            )
          })}
        </div>
      )}

      {/* Historical Snapshot Section (archived habits completed on this historical date) */}
      {dayStats.extraCompletions.length > 0 ? (
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-text-secondary mb-3">
            <History className="w-4 h-4 text-accent" />
            <span>Preserved Historical Records (Archived/Edited Habits)</span>
          </div>
          <div className="space-y-2">
            {dayStats.extraCompletions.map((comp) => (
              <div
                key={comp.id}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-elevated/60 border border-border text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                  <span className="font-medium text-text-primary">
                    {comp.habit_title_snapshot}
                  </span>
                  {comp.target_snapshot ? (
                    <span className="text-text-muted">({comp.target_snapshot})</span>
                  ) : null}
                </div>
                <span className="text-text-muted">{comp.category_name_snapshot}</span>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <HabitFormModal
        isOpen={habitModalOpen}
        onClose={() => {
          setHabitModalOpen(false)
          setEditingHabit(null)
        }}
        onSave={handleSaveHabit}
        initialHabit={editingHabit}
        categories={categories}
      />

      <CategoryManagerModal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        categories={categories}
        onAdd={addCategory}
        onUpdate={editCategory}
        onDelete={removeCategory}
      />

      <ConfirmDialog
        isOpen={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        title="Archive this habit?"
        description={`"${archiveTarget?.title}" will be removed from your active tracker, while all historical completion records and analytics remain preserved.`}
        confirmLabel="Archive Habit"
        loading={archiving}
      />
    </div>
  )
}
