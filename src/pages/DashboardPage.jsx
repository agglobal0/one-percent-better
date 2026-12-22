import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Flame,
  Trophy,
  CheckCircle2,
  Plus,
  Sparkles,
  ArrowRight,
  Star,
  CalendarDays,
  Award,
  Check,
  Pencil,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Card, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ProgressBar } from '../components/ui/ProgressBar'
import { Checkbox } from '../components/ui/Checkbox'
import { EmptyState } from '../components/ui/EmptyState'
import { DashboardSkeleton } from '../components/ui/Skeleton'
import { HabitFormModal } from '../components/habits/HabitFormModal'
import {
  formatFullDateHeader,
  getMonthEndKey,
  getMonthStartKey,
  getTodayKey,
  getWeekEndKey,
  getWeekStartKey,
} from '../utils/dateUtils'
import { getDailyQuote } from '../utils/constants'
import {
  computeRangeAnalytics,
  getDayStats,
  getEncouragingMessage,
} from '../utils/habitAnalytics'

export function DashboardPage() {
  const {
    loading,
    profile,
    settings,
    categories,
    habits,
    completions,
    completionLookup,
    streaks,
    dailyPriorities,
    goals,
    journalEntries,
    focusSessions,
    toggleHabit,
    addHabit,
    savePriority,
    removePriority,
  } = useAppData()
  const { user } = useAuth()
  const toast = useToast()

  const [quickHabitOpen, setQuickHabitOpen] = useState(false)
  const [priorityDraft, setPriorityDraft] = useState('')
  const [editingPriority, setEditingPriority] = useState(false)
  const [savingPriority, setSavingPriority] = useState(false)

  const todayKey = getTodayKey()
  const now = new Date()
  const displayName =
    profile?.display_name || user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Grower'

  const quote = useMemo(() => getDailyQuote(todayKey), [todayKey])
  const todayStats = useMemo(
    () => getDayStats(todayKey, habits, completionLookup, todayKey),
    [todayKey, habits, completionLookup]
  )

  const weekStartDay = settings?.week_start_day ?? 1
  const weekStart = getWeekStartKey(todayKey, weekStartDay)
  const weekEnd = getWeekEndKey(todayKey, weekStartDay)
  const monthStart = getMonthStartKey(now.getFullYear(), now.getMonth())
  const monthEnd = getMonthEndKey(now.getFullYear(), now.getMonth())

  const weeklyAnalytics = useMemo(
    () => computeRangeAnalytics(habits, categories, completions, weekStart, weekEnd, todayKey),
    [habits, categories, completions, weekStart, weekEnd, todayKey]
  )

  const monthlyAnalytics = useMemo(
    () => computeRangeAnalytics(habits, categories, completions, monthStart, monthEnd, todayKey),
    [habits, categories, completions, monthStart, monthEnd, todayKey]
  )

  const todayPriority = useMemo(
    () => dailyPriorities.find((p) => p.priority_date === todayKey) || null,
    [dailyPriorities, todayKey]
  )

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  )

  const incompleteTodayHabits = useMemo(
    () => todayStats.scheduledHabits.filter((h) => !todayStats.completedMap.has(h.id)),
    [todayStats]
  )

  // Real earned achievements derived strictly from user's Supabase records
  const achievements = useMemo(() => {
    const list = []
    if (streaks.totalPerfectDays >= 1) {
      list.push({
        title: 'First 100% Day',
        detail: `${streaks.totalPerfectDays} perfect day${streaks.totalPerfectDays > 1 ? 's' : ''} logged`,
        tone: 'text-accent',
      })
    }
    if (streaks.longestStreak >= 3) {
      list.push({
        title: `${streaks.longestStreak}-Day Streak Record`,
        detail: 'Consistent daily execution',
        tone: 'text-amber-400',
      })
    }
    if (completions.length >= 10) {
      list.push({
        title: `${completions.length} Habit Check-ins`,
        detail: 'Compounding 1% daily',
        tone: 'text-sky-400',
      })
    }
    const totalFocusMins = focusSessions
      .filter((s) => s.session_type === 'focus')
      .reduce((acc, s) => acc + (s.actual_minutes || 0), 0)
    if (totalFocusMins >= 25) {
      list.push({
        title: `${totalFocusMins} Focus Minutes`,
        detail: 'Deep work sessions saved',
        tone: 'text-purple-400',
      })
    }
    if (journalEntries.length >= 1) {
      list.push({
        title: `${journalEntries.length} Journal Reflection${journalEntries.length > 1 ? 's' : ''}`,
        detail: 'Self-awareness in practice',
        tone: 'text-pink-400',
      })
    }
    const completedGoalsCount = goals.filter((g) => g.status === 'completed').length
    if (completedGoalsCount >= 1) {
      list.push({
        title: `${completedGoalsCount} Goal${completedGoalsCount > 1 ? 's' : ''} Achieved`,
        detail: 'Milestone unlocked',
        tone: 'text-emerald-400',
      })
    }
    return list.slice(0, 4)
  }, [streaks, completions.length, focusSessions, journalEntries.length, goals])

  const handleSavePriority = async (e) => {
    e.preventDefault()
    if (!priorityDraft.trim()) return
    setSavingPriority(true)
    try {
      await savePriority(todayKey, priorityDraft, todayPriority?.is_completed || false)
      setEditingPriority(false)
      setPriorityDraft('')
      toast.success('Priority saved')
    } catch (err) {
      toast.error('Failed to save priority', err.message)
    } finally {
      setSavingPriority(false)
    }
  }

  const handleTogglePriority = async () => {
    if (!todayPriority) return
    try {
      await savePriority(todayKey, todayPriority.title, !todayPriority.is_completed)
    } catch (err) {
      toast.error('Failed to update priority', err.message)
    }
  }

  if (loading) {
    return <DashboardSkeleton />
  }

  const activeHabitsCount = habits.filter((h) => !h.is_archived && h.is_active).length

  return (
    <div className="space-y-6">
      {/* Header & Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-accent uppercase tracking-wider mb-1">
            {formatFullDateHeader(now)}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Welcome back, {displayName}
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            {getEncouragingMessage(todayStats.percentage, streaks.currentStreak)}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link to="/tracker">
            <Button variant="secondary" size="md">
              <CalendarDays className="w-4 h-4" />
              <span>Daily Tracker</span>
            </Button>
          </Link>
          <Button size="md" onClick={() => setQuickHabitOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>Quick Add Habit</span>
          </Button>
        </div>
      </div>

      {/* Daily Motivational Quote */}
      <div className="rounded-xl bg-surface border border-border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Sparkles className="w-4 h-4 text-accent shrink-0" />
          <p className="text-xs sm:text-sm text-text-primary font-medium truncate">
            “{quote.quote}”
          </p>
        </div>
        <span className="text-[11px] text-text-muted shrink-0">— {quote.author}</span>
      </div>

      {/* Daily 100% Celebration Banner */}
      {todayStats.totalScheduled > 0 && todayStats.percentage === 100 ? (
        <div className="rounded-xl bg-accent/12 border border-accent/35 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent text-neutral-950 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary">
                100% Daily Completion Achieved!
              </p>
              <p className="text-xs text-text-secondary">
                All {todayStats.totalScheduled} scheduled habits are complete today. Consistency beats motivation.
              </p>
            </div>
          </div>
          <Link to="/journal" className="hidden sm:block shrink-0">
            <Button size="sm" variant="secondary">
              Write Evening Reflection
            </Button>
          </Link>
        </div>
      ) : null}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary mb-2">
            <span>Today’s Completion</span>
            <CheckCircle2 className="w-4 h-4 text-accent" />
          </div>
          <div className="flex items-baseline justify-between mb-2.5">
            <span className="text-2xl font-bold text-text-primary tabular-nums">
              {todayStats.percentage}%
            </span>
            <span className="text-xs text-text-muted tabular-nums">
              {todayStats.totalCompleted} / {todayStats.totalScheduled} habits
            </span>
          </div>
          <ProgressBar value={todayStats.percentage} height="h-1.5" />
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary mb-2">
            <span>Current Streak</span>
            <Flame className="w-4 h-4 text-accent" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-text-primary tabular-nums">
              {streaks.currentStreak}
            </span>
            <span className="text-xs text-text-muted">
              day{streaks.currentStreak === 1 ? '' : 's'}
            </span>
          </div>
          <p className="text-[11px] text-text-muted mt-2">
            {streaks.totalPartialDays > 0
              ? `${streaks.totalPartialDays} partial day${streaks.totalPartialDays > 1 ? 's' : ''} also tracked`
              : 'All scheduled habits = streak day'}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary mb-2">
            <span>Longest Streak</span>
            <Trophy className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-text-primary tabular-nums">
              {streaks.longestStreak}
            </span>
            <span className="text-xs text-text-muted">
              day{streaks.longestStreak === 1 ? '' : 's'}
            </span>
          </div>
          <p className="text-[11px] text-text-muted mt-2">
            Personal record preserved permanently
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary mb-2">
            <span>Weekly & Monthly</span>
            <TrendingUp className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-xl font-bold text-text-primary tabular-nums">
                {weeklyAnalytics.overallPercentage}%
              </span>
              <span className="block text-[11px] text-text-muted">This week</span>
            </div>
            <div className="h-8 w-px bg-border" />
            <div>
              <span className="text-xl font-bold text-text-primary tabular-nums">
                {monthlyAnalytics.overallPercentage}%
              </span>
              <span className="block text-[11px] text-text-muted">This month</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Main Content Grid */}
      {activeHabitsCount === 0 && habits.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Your 1% BETTER journey starts with one habit"
          description="Add your first daily habit or set today’s #1 priority task to begin tracking real consistency."
          action={
            <Button onClick={() => setQuickHabitOpen(true)}>
              <Plus className="w-4 h-4" />
              <span>Add your first habit</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left 2 Columns: Priority Task + Quick Incomplete Habits */}
          <div className="lg:col-span-2 space-y-5">
            {/* Today's Priority Task (Most Important Task) */}
            <Card>
              <CardHeader
                title="Today’s Priority Task"
                subtitle="Your #1 Most Important Task (MIT) for today"
                action={
                  todayPriority && !editingPriority ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPriorityDraft(todayPriority.title)
                          setEditingPriority(true)
                        }}
                        className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated"
                        aria-label="Edit priority task"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePriority(todayKey)}
                        className="p-1.5 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/10"
                        aria-label="Clear priority task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : null
                }
              />

              {editingPriority || !todayPriority ? (
                <form onSubmit={handleSavePriority} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={priorityDraft}
                    onChange={(e) => setPriorityDraft(e.target.value)}
                    placeholder="What single task will make today a win?"
                    className="flex-1 h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
                  />
                  <div className="flex items-center gap-2">
                    <Button type="submit" size="sm" loading={savingPriority} className="h-9">
                      <Star className="w-3.5 h-3.5" />
                      <span>Set Priority</span>
                    </Button>
                    {editingPriority ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingPriority(false)
                          setPriorityDraft('')
                        }}
                        className="h-9"
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </form>
              ) : (
                <div
                  onClick={handleTogglePriority}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    todayPriority.is_completed
                      ? 'bg-accent/10 border-accent/30'
                      : 'bg-elevated border-border hover:border-border-strong'
                  }`}
                >
                  <Checkbox
                    checked={todayPriority.is_completed}
                    onChange={handleTogglePriority}
                    ariaLabel="Toggle today's priority task"
                  />
                  <span
                    className={`text-sm font-medium ${
                      todayPriority.is_completed
                        ? 'text-text-secondary line-through'
                        : 'text-text-primary'
                    }`}
                  >
                    {todayPriority.title}
                  </span>
                </div>
              )}
            </Card>

            {/* Quick Access to Incomplete Habits */}
            <Card>
              <CardHeader
                title="Remaining Habits Today"
                subtitle={
                  todayStats.totalScheduled === 0
                    ? 'No habits scheduled for today.'
                    : incompleteTodayHabits.length === 0
                    ? 'All scheduled habits complete for today!'
                    : `${incompleteTodayHabits.length} remaining out of ${todayStats.totalScheduled} scheduled`
                }
                action={
                  <Link
                    to="/tracker"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
                  >
                    <span>View all</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                }
              />

              {todayStats.totalScheduled === 0 ? (
                <div className="py-6 text-center text-xs text-text-muted">
                  No habits scheduled for today. Add one or adjust your weekly schedule in Daily Tracker.
                </div>
              ) : incompleteTodayHabits.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-accent/15 text-accent flex items-center justify-center mx-auto">
                    <Check className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-medium text-text-primary">Clean sweep for today</p>
                  <p className="text-xs text-text-secondary">
                    Small improvements create big changes.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {incompleteTodayHabits.slice(0, 8).map((habit) => {
                    const cat = categoryMap.get(habit.category_id)
                    return (
                      <div
                        key={habit.id}
                        onClick={() => toggleHabit(habit, todayKey)}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-elevated/70 border border-border hover:border-border-strong cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Checkbox
                            checked={false}
                            onChange={() => toggleHabit(habit, todayKey)}
                            ariaLabel={`Complete ${habit.title}`}
                          />
                          <span className="text-sm text-text-primary truncate">{habit.title}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {habit.target_value != null && habit.target_unit ? (
                            <span className="text-[11px] text-text-muted tabular-nums">
                              {habit.target_value} {habit.target_unit}
                            </span>
                          ) : null}
                          {cat ? (
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: cat.color }}
                              title={cat.name}
                            />
                          ) : null}
                        </div>
                      </div>
                    )
                  })}
                  {incompleteTodayHabits.length > 8 ? (
                    <Link
                      to="/tracker"
                      className="block text-center text-xs text-text-secondary hover:text-accent pt-2"
                    >
                      +{incompleteTodayHabits.length - 8} more in Daily Tracker
                    </Link>
                  ) : null}
                </div>
              )}
            </Card>
          </div>

          {/* Right Column: Weekly & Monthly Progress + Achievements */}
          <div className="space-y-5">
            <Card>
              <CardHeader
                title="Progress Overview"
                subtitle="Scheduled vs. completed instances"
                action={
                  <Link
                    to="/analytics"
                    className="text-xs text-accent hover:text-accent-hover font-medium"
                  >
                    Analytics
                  </Link>
                }
              />
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-text-secondary">Today</span>
                    <span className="font-medium text-text-primary tabular-nums">
                      {todayStats.totalCompleted}/{todayStats.totalScheduled} ({todayStats.percentage}%)
                    </span>
                  </div>
                  <ProgressBar value={todayStats.percentage} />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-text-secondary">This Week</span>
                    <span className="font-medium text-text-primary tabular-nums">
                      {weeklyAnalytics.totalCompletedInstances}/{weeklyAnalytics.totalScheduledInstances} ({weeklyAnalytics.overallPercentage}%)
                    </span>
                  </div>
                  <ProgressBar value={weeklyAnalytics.overallPercentage} />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-text-secondary">This Month</span>
                    <span className="font-medium text-text-primary tabular-nums">
                      {monthlyAnalytics.totalCompletedInstances}/{monthlyAnalytics.totalScheduledInstances} ({monthlyAnalytics.overallPercentage}%)
                    </span>
                  </div>
                  <ProgressBar value={monthlyAnalytics.overallPercentage} />
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Recent Achievements"
                subtitle="Milestones earned from your real history"
              />
              {achievements.length === 0 ? (
                <div className="py-6 text-center space-y-2">
                  <Award className="w-7 h-7 text-text-muted mx-auto" />
                  <p className="text-xs text-text-secondary">
                    Complete your first day, focus session, or journal entry to unlock records.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {achievements.map((item) => (
                    <div
                      key={item.title}
                      className="flex items-start gap-3 p-3 rounded-xl bg-elevated/70 border border-border"
                    >
                      <Award className={`w-4 h-4 shrink-0 mt-0.5 ${item.tone}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-primary">{item.title}</p>
                        <p className="text-[11px] text-text-muted mt-0.5">{item.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      <HabitFormModal
        isOpen={quickHabitOpen}
        onClose={() => setQuickHabitOpen(false)}
        onSave={addHabit}
        categories={categories}
      />
    </div>
  )
}
