import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Flame,
  Trophy,
  TrendingUp,
  Award,
  AlertCircle,
  BarChart3,
} from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { Card, CardHeader } from '../components/ui/Card'
import { ProgressBar } from '../components/ui/ProgressBar'
import { EmptyState } from '../components/ui/EmptyState'
import {
  BarComparisonChart,
  CalendarHeatmap,
  TrendLineChart,
} from '../components/charts/ProgressCharts'
import {
  addDays,
  getMonthEndKey,
  getMonthStartKey,
  getTodayKey,
  getWeekEndKey,
  getWeekStartKey,
} from '../utils/dateUtils'
import { computeRangeAnalytics, getDayStats } from '../utils/habitAnalytics'

const RANGE_PRESETS = [
  { id: '7d', label: 'Last 7 days', days: 6 },
  { id: '30d', label: 'Last 30 days', days: 29 },
  { id: '90d', label: 'Last 90 days', days: 89 },
  { id: '12m', label: 'Last 12 months', days: 364 },
  { id: 'custom', label: 'Custom range', days: null },
]

export function AnalyticsPage() {
  const { habits, categories, completions, completionLookup, streaks, settings } = useAppData()
  const navigate = useNavigate()
  const todayKey = getTodayKey()
  const now = new Date()

  const [preset, setPreset] = useState('30d')
  const [customStart, setCustomStart] = useState(addDays(todayKey, -29))
  const [customEnd, setCustomEnd] = useState(todayKey)

  const { startKey, endKey } = useMemo(() => {
    if (preset === 'custom') {
      const s = customStart <= customEnd ? customStart : customEnd
      const e = customEnd > todayKey ? todayKey : customEnd
      return { startKey: s, endKey: e }
    }
    const found = RANGE_PRESETS.find((r) => r.id === preset) || RANGE_PRESETS[1]
    return {
      startKey: addDays(todayKey, -found.days),
      endKey: todayKey,
    }
  }, [preset, customStart, customEnd, todayKey])

  const analytics = useMemo(
    () => computeRangeAnalytics(habits, categories, completions, startKey, endKey, todayKey),
    [habits, categories, completions, startKey, endKey, todayKey]
  )

  const dailyStats = useMemo(
    () => getDayStats(todayKey, habits, completionLookup, todayKey),
    [todayKey, habits, completionLookup]
  )

  const weekStartDay = settings?.week_start_day ?? 1
  const weeklyStats = useMemo(
    () =>
      computeRangeAnalytics(
        habits,
        categories,
        completions,
        getWeekStartKey(todayKey, weekStartDay),
        getWeekEndKey(todayKey, weekStartDay),
        todayKey
      ),
    [habits, categories, completions, todayKey, weekStartDay]
  )

  const monthlyStats = useMemo(
    () =>
      computeRangeAnalytics(
        habits,
        categories,
        completions,
        getMonthStartKey(now.getFullYear(), now.getMonth()),
        getMonthEndKey(now.getFullYear(), now.getMonth()),
        todayKey
      ),
    [habits, categories, completions, now, todayKey]
  )

  if (habits.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Analytics</h1>
          <p className="text-xs text-text-secondary mt-1">
            Real performance insights calculated from your scheduled habit instances.
          </p>
        </div>
        <EmptyState
          icon={BarChart3}
          title="No analytics data yet"
          description="Create and track habits in your Daily Tracker to unlock consistency graphs, category breakdowns, and heatmaps."
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header & Date Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Analytics</h1>
          <p className="text-xs text-text-secondary mt-1">
            Excludes future days, days prior to habit creation, paused periods, and unscheduled weekdays.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-surface border border-border">
            {RANGE_PRESETS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setPreset(r.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  preset === r.id
                    ? 'bg-accent text-neutral-950 font-semibold'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {preset === 'custom' ? (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                max={todayKey}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-surface border border-border text-xs text-text-primary"
              />
              <span className="text-xs text-text-muted">to</span>
              <input
                type="date"
                value={customEnd}
                max={todayKey}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-surface border border-border text-xs text-text-primary"
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* Top Percentage & Streak Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <Card className="p-4">
          <p className="text-[11px] text-text-secondary mb-1">Daily</p>
          <p className="text-2xl font-bold text-text-primary tabular-nums">{dailyStats.percentage}%</p>
          <p className="text-[11px] text-text-muted mt-1 tabular-nums">
            {dailyStats.totalCompleted}/{dailyStats.totalScheduled} today
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] text-text-secondary mb-1">Weekly</p>
          <p className="text-2xl font-bold text-text-primary tabular-nums">
            {weeklyStats.overallPercentage}%
          </p>
          <p className="text-[11px] text-text-muted mt-1 tabular-nums">
            {weeklyStats.totalCompletedInstances}/{weeklyStats.totalScheduledInstances}
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] text-text-secondary mb-1">Monthly</p>
          <p className="text-2xl font-bold text-text-primary tabular-nums">
            {monthlyStats.overallPercentage}%
          </p>
          <p className="text-[11px] text-text-muted mt-1 tabular-nums">
            {monthlyStats.totalCompletedInstances}/{monthlyStats.totalScheduledInstances}
          </p>
        </Card>

        <Card className="p-4 border-accent/25">
          <p className="text-[11px] text-accent mb-1 font-medium">Range Overall</p>
          <p className="text-2xl font-bold text-text-primary tabular-nums">
            {analytics.overallPercentage}%
          </p>
          <p className="text-[11px] text-text-muted mt-1 tabular-nums">
            {analytics.totalCompletedInstances}/{analytics.totalScheduledInstances}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-[11px] text-text-secondary mb-1">
            <span>Current Streak</span>
            <Flame className="w-3.5 h-3.5 text-accent" />
          </div>
          <p className="text-2xl font-bold text-text-primary tabular-nums">{streaks.currentStreak}d</p>
          <p className="text-[11px] text-text-muted mt-1">Perfect days</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-[11px] text-text-secondary mb-1">
            <span>Longest Streak</span>
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-text-primary tabular-nums">{streaks.longestStreak}d</p>
          <p className="text-[11px] text-text-muted mt-1">All-time best</p>
        </Card>
      </div>

      {/* Consistency Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">Most Consistent Habit</p>
              <p className="text-sm font-semibold text-text-primary truncate">
                {analytics.mostConsistentHabit ? analytics.mostConsistentHabit.habit.title : '—'}
              </p>
            </div>
          </div>
          {analytics.mostConsistentHabit ? (
            <span className="text-lg font-bold text-accent tabular-nums shrink-0">
              {analytics.mostConsistentHabit.rate}%
            </span>
          ) : null}
        </Card>

        <Card className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary">Focus Opportunity (Least Consistent)</p>
              <p className="text-sm font-semibold text-text-primary truncate">
                {analytics.leastConsistentHabit ? analytics.leastConsistentHabit.habit.title : '—'}
              </p>
            </div>
          </div>
          {analytics.leastConsistentHabit ? (
            <span className="text-lg font-bold text-amber-400 tabular-nums shrink-0">
              {analytics.leastConsistentHabit.rate}%
            </span>
          ) : null}
        </Card>
      </div>

      {/* Graphs Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            title="Daily Progress Trend"
            subtitle={`${startKey} to ${endKey}`}
            action={<TrendingUp className="w-4 h-4 text-accent" />}
          />
          <TrendLineChart data={analytics.dailySeries} />
        </Card>

        <Card>
          <CardHeader
            title="Weekly Performance"
            subtitle="7-day completion rate buckets"
          />
          <BarComparisonChart data={analytics.weeklyBuckets} />
        </Card>
      </div>

      {/* Monthly Performance & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            title="Monthly Performance"
            subtitle="Aggregated completion percentage by month"
          />
          <BarComparisonChart data={analytics.monthlyBuckets} />
        </Card>

        <Card>
          <CardHeader
            title="Category-wise Completion"
            subtitle="Performance across your life pillars"
          />
          {analytics.categoryBreakdown.length === 0 ? (
            <p className="text-xs text-text-muted py-8 text-center">No scheduled categories in range.</p>
          ) : (
            <div className="space-y-3.5">
              {analytics.categoryBreakdown.map((cat) => (
                <div key={cat.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="font-medium text-text-primary truncate">{cat.name}</span>
                    </div>
                    <span className="text-text-secondary tabular-nums shrink-0">
                      {cat.completed}/{cat.scheduled} ({cat.rate}%)
                    </span>
                  </div>
                  <ProgressBar value={cat.rate} height="h-1.5" />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Calendar Heatmap */}
      <Card>
        <CardHeader
          title="Consistency Heatmap"
          subtitle="Click any day square to inspect or edit that date in Daily Tracker"
        />
        <CalendarHeatmap
          dailySeries={analytics.dailySeries}
          onSelectDate={(dateKey) => navigate(`/tracker?date=${dateKey}`)}
        />
      </Card>
    </div>
  )
}
