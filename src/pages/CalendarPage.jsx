import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CheckCircle2,
  Circle,
  ExternalLink,
  BookOpen,
} from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { Card, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Checkbox } from '../components/ui/Checkbox'
import { ProgressBar } from '../components/ui/ProgressBar'
import {
  formatDisplayDate,
  getDaysInMonth,
  getMonthName,
  getTodayKey,
  getWeekdayName,
  isFutureDate,
  isLeapYear,
  toLocalDateKey,
} from '../utils/dateUtils'
import { getDayStats } from '../utils/habitAnalytics'

export function CalendarPage() {
  const {
    habits,
    categories,
    completionLookup,
    journalEntries,
    settings,
    toggleHabit,
  } = useAppData()

  const todayKey = getTodayKey()
  const now = new Date()
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth()) // 0-11
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey)

  const weekStartDay = settings?.week_start_day ?? 1 // 0=Sun, 1=Mon

  const weekdayHeaders = useMemo(() => {
    const order = []
    for (let i = 0; i < 7; i++) {
      order.push((weekStartDay + i) % 7)
    }
    return order
  }, [weekStartDay])

  const yearOptions = useMemo(() => {
    const curr = now.getFullYear()
    const years = []
    for (let y = curr - 5; y <= curr + 2; y++) {
      years.push(y)
    }
    return years
  }, [now])

  const calendarCells = useMemo(() => {
    const daysInMonth = getDaysInMonth(viewYear, viewMonth)
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay()
    const leadingEmpty = (firstDayOfWeek - weekStartDay + 7) % 7

    const cells = []
    for (let i = 0; i < leadingEmpty; i++) {
      cells.push({ empty: true, key: `empty-start-${i}` })
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(viewYear, viewMonth, day)
      const dateKey = toLocalDateKey(dateObj)
      const stats = getDayStats(dateKey, habits, completionLookup, todayKey)
      cells.push({
        empty: false,
        day,
        dateKey,
        stats,
        isToday: dateKey === todayKey,
        isFuture: isFutureDate(dateKey, todayKey),
      })
    }

    while (cells.length % 7 !== 0) {
      cells.push({ empty: true, key: `empty-end-${cells.length}` })
    }
    return cells
  }, [viewYear, viewMonth, weekStartDay, habits, completionLookup, todayKey])

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const jumpToday = () => {
    const d = new Date()
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
    setSelectedDateKey(todayKey)
  }

  const selectedDayStats = useMemo(
    () => getDayStats(selectedDateKey, habits, completionLookup, todayKey),
    [selectedDateKey, habits, completionLookup, todayKey]
  )

  const selectedJournal = useMemo(
    () => journalEntries.find((j) => j.entry_date === selectedDateKey) || null,
    [journalEntries, selectedDateKey]
  )

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  )

  const completedHabitsForDay = useMemo(
    () => selectedDayStats.scheduledHabits.filter((h) => selectedDayStats.completedMap.has(h.id)),
    [selectedDayStats]
  )
  const incompleteHabitsForDay = useMemo(
    () => selectedDayStats.scheduledHabits.filter((h) => !selectedDayStats.completedMap.has(h.id)),
    [selectedDayStats]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Calendar & History</h1>
          <p className="text-xs text-text-secondary mt-1">
            Inspect any day, month, or year. Historical records remain permanently intact.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={jumpToday}>
          Jump to Today
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Monthly Calendar Grid */}
        <Card className="xl:col-span-2 p-4 sm:p-5">
          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewYear((y) => y - 1)}
                className="p-2 rounded-lg bg-elevated border border-border hover:border-border-strong text-text-secondary hover:text-text-primary"
                title="Previous year"
                aria-label="Previous year"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goPrevMonth}
                className="p-2 rounded-lg bg-elevated border border-border hover:border-border-strong text-text-secondary hover:text-text-primary"
                title="Previous month"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                aria-label="Select month"
                className="h-9 px-3 rounded-lg bg-elevated border border-border text-sm font-semibold text-text-primary focus:outline-none focus:border-accent"
              >
                {Array.from({ length: 12 }, (_, idx) => (
                  <option key={idx} value={idx}>
                    {getMonthName(idx)}
                  </option>
                ))}
              </select>

              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                aria-label="Select year"
                className="h-9 px-3 rounded-lg bg-elevated border border-border text-sm font-semibold text-text-primary focus:outline-none focus:border-accent tabular-nums"
              >
                {yearOptions.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>

              {isLeapYear(viewYear) && viewMonth === 1 ? (
                <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-elevated text-[10px] text-text-muted">
                  Leap Year (29d)
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goNextMonth}
                className="p-2 rounded-lg bg-elevated border border-border hover:border-border-strong text-text-secondary hover:text-text-primary"
                title="Next month"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewYear((y) => y + 1)}
                className="p-2 rounded-lg bg-elevated border border-border hover:border-border-strong text-text-secondary hover:text-text-primary"
                title="Next year"
                aria-label="Next year"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {weekdayHeaders.map((dayIdx) => (
              <div
                key={dayIdx}
                className="text-center text-[11px] font-medium text-text-muted py-1 uppercase tracking-wider"
              >
                {getWeekdayName(dayIdx, true)}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell) => {
              if (cell.empty) {
                return <div key={cell.key} className="aspect-square rounded-xl bg-transparent" />
              }

              const { stats, dateKey, day, isToday, isFuture } = cell
              const isSelected = dateKey === selectedDateKey

              let statusClass = 'bg-elevated/40 border-border text-text-muted'
              let dotColor = ''

              if (isFuture) {
                statusClass = 'bg-elevated/25 border-border/60 text-text-muted opacity-60'
              } else if (stats.status === 'complete') {
                statusClass = 'bg-accent/15 border-accent/40 text-text-primary'
                dotColor = 'bg-accent'
              } else if (stats.status === 'partial') {
                statusClass = 'bg-amber-500/15 border-amber-500/35 text-text-primary'
                dotColor = 'bg-amber-400'
              } else if (stats.status === 'missed') {
                statusClass = 'bg-subtle/60 border-border-strong text-text-secondary'
                dotColor = 'bg-zinc-500'
              }

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(dateKey)}
                  className={`aspect-square p-1.5 sm:p-2 rounded-xl border flex flex-col items-center justify-between transition-all ${statusClass} ${
                    isSelected ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : ''
                  } ${isToday && !isSelected ? 'ring-1 ring-white/40' : ''}`}
                >
                  <div className="w-full flex items-center justify-between">
                    <span className={`text-xs sm:text-sm font-semibold tabular-nums ${isToday ? 'text-accent' : ''}`}>
                      {day}
                    </span>
                    {dotColor ? <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} /> : null}
                  </div>

                  {!isFuture && stats.totalScheduled > 0 ? (
                    <span className="text-[10px] font-medium tabular-nums opacity-85">
                      {stats.percentage}%
                    </span>
                  ) : (
                    <span className="text-[10px] opacity-40">—</span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 mt-5 pt-4 border-t border-border text-xs text-text-secondary">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-accent/25 border border-accent" />
              <span>All completed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-500/25 border border-amber-400" />
              <span>Partially completed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-subtle border border-border-strong" />
              <span>0 completed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border border-white/50" />
              <span>Today</span>
            </div>
          </div>
        </Card>

        {/* Selected Date Inspector */}
        <Card className="p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <CardHeader
              title={formatDisplayDate(selectedDateKey, settings?.date_format)}
              subtitle={
                isFutureDate(selectedDateKey, todayKey)
                  ? 'Future scheduled preview'
                  : selectedDayStats.totalScheduled > 0
                  ? `${selectedDayStats.totalCompleted} of ${selectedDayStats.totalScheduled} habits completed (${selectedDayStats.percentage}%)`
                  : 'No habits scheduled on this date'
              }
              className="mb-2"
            />

            {!isFutureDate(selectedDateKey, todayKey) && selectedDayStats.totalScheduled > 0 ? (
              <ProgressBar value={selectedDayStats.percentage} height="h-2" />
            ) : null}

            {/* Completed Habits */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-accent flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Completed ({completedHabitsForDay.length + selectedDayStats.extraCompletions.length})</span>
              </p>

              {completedHabitsForDay.length === 0 && selectedDayStats.extraCompletions.length === 0 ? (
                <p className="text-xs text-text-muted pl-5">No habits completed on this date.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {completedHabitsForDay.map((h) => (
                    <div
                      key={h.id}
                      onClick={() => !isFutureDate(selectedDateKey, todayKey) && toggleHabit(h, selectedDateKey)}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-accent/10 border border-accent/25 text-xs cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Checkbox
                          size="sm"
                          checked={true}
                          disabled={isFutureDate(selectedDateKey, todayKey)}
                          onChange={() => toggleHabit(h, selectedDateKey)}
                        />
                        <span className="text-text-primary truncate">{h.title}</span>
                      </div>
                      <span className="text-[10px] text-text-muted shrink-0">
                        {categoryMap.get(h.category_id)?.name || ''}
                      </span>
                    </div>
                  ))}
                  {selectedDayStats.extraCompletions.map((comp) => (
                    <div
                      key={comp.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-elevated border border-border text-xs"
                    >
                      <span className="text-text-primary truncate">{comp.habit_title_snapshot}</span>
                      <span className="text-[10px] text-text-muted shrink-0">Archived</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Incomplete Habits */}
            <div className="space-y-2 pt-2 border-t border-border">
              <p className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Circle className="w-3.5 h-3.5" />
                <span>
                  {isFutureDate(selectedDateKey, todayKey) ? 'Scheduled' : 'Incomplete'} ({incompleteHabitsForDay.length})
                </span>
              </p>

              {incompleteHabitsForDay.length === 0 ? (
                <p className="text-xs text-text-muted pl-5">None remaining.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {incompleteHabitsForDay.map((h) => (
                    <div
                      key={h.id}
                      onClick={() => !isFutureDate(selectedDateKey, todayKey) && toggleHabit(h, selectedDateKey)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-elevated/60 border border-border text-xs ${
                        isFutureDate(selectedDateKey, todayKey) ? 'cursor-default' : 'cursor-pointer hover:border-border-strong'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Checkbox
                          size="sm"
                          checked={false}
                          disabled={isFutureDate(selectedDateKey, todayKey)}
                          onChange={() => toggleHabit(h, selectedDateKey)}
                        />
                        <span className="text-text-primary truncate">{h.title}</span>
                      </div>
                      <span className="text-[10px] text-text-muted shrink-0">
                        {categoryMap.get(h.category_id)?.name || ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Journal Snippet if recorded */}
            {selectedJournal ? (
              <div className="p-3 rounded-xl bg-elevated border border-border space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-text-primary">
                  <BookOpen className="w-3.5 h-3.5 text-accent" />
                  <span>Journal Reflection Saved</span>
                </div>
                {selectedJournal.biggest_achievement ? (
                  <p className="text-xs text-text-secondary line-clamp-2">
                    Win: {selectedJournal.biggest_achievement}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          <Link to={`/tracker?date=${selectedDateKey}`} className="block pt-2">
            <Button variant="secondary" className="w-full">
              <span>Open in Daily Tracker</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  )
}
