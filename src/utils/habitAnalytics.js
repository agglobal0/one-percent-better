import {
  addDays,
  getDateRangeKeys,
  getTodayKey,
  parseLocalDate,
} from './dateUtils.js'

/**
 * Determines whether a habit was scheduled on a specific local date (YYYY-MM-DD).
 * Respects:
 * 1. Future dates never count as missed (we still allow viewing future schedule in UI if desired,
 *    but analytics/streaks pass <= todayKey).
 * 2. Days before habit.created_date are NOT counted.
 * 3. Disabled periods & archived periods stored in habit.active_periods are NOT counted.
 * 4. Unscheduled weekdays are NOT counted.
 */
export function isHabitScheduledOnDate(habit, dateKey) {
  if (!habit) return false

  const createdDate = habit.created_date || (habit.created_at ? habit.created_at.slice(0, 10) : null)
  if (createdDate && dateKey < createdDate) {
    return false
  }

  // Check active_periods if populated
  const periods = Array.isArray(habit.active_periods) ? habit.active_periods : []
  if (periods.length > 0) {
    const inActivePeriod = periods.some((period) => {
      if (!period || !period.start) return false
      const afterStart = dateKey >= period.start
      const beforeEnd = !period.end || dateKey <= period.end
      return afterStart && beforeEnd
    })
    if (!inActivePeriod) return false
  } else {
    // Fallback if active_periods empty
    if (habit.is_archived && habit.archived_at) {
      const archivedDate = habit.archived_at.slice(0, 10)
      if (dateKey > archivedDate) return false
    }
    if (!habit.is_active && dateKey >= getTodayKey()) {
      return false
    }
  }

  // Check weekday scheduling
  const weekdays = Array.isArray(habit.weekdays) && habit.weekdays.length > 0
    ? habit.weekdays
    : [0, 1, 2, 3, 4, 5, 6]

  if (habit.frequency_type === 'weekly' || weekdays.length < 7) {
    const dayOfWeek = parseLocalDate(dateKey).getDay()
    if (!weekdays.includes(dayOfWeek)) {
      return false
    }
  }

  return true
}

/**
 * Builds a lookup map of completions:
 * Map<dateKey, Map<habitId, completionRow>>
 */
export function buildCompletionLookup(completions = []) {
  const byDate = new Map()
  for (const row of completions) {
    if (!row.completed) continue
    const dateKey = row.completion_date
    if (!byDate.has(dateKey)) {
      byDate.set(dateKey, new Map())
    }
    byDate.get(dateKey).set(row.habit_id, row)
  }
  return byDate
}

/**
 * Computes completion stats for a single dateKey.
 * Preserves historical records even if a habit was later archived/deleted:
 * - Scheduled habits on dateKey determine expected count.
 * - Any completed record on dateKey for a habit that was archived later still shows in completed!
 */
export function getDayStats(dateKey, habits = [], completionLookup = new Map(), todayKey = getTodayKey()) {
  const completedMap = completionLookup.get(dateKey) || new Map()
  const scheduledHabits = habits.filter((h) => isHabitScheduledOnDate(h, dateKey))
  const scheduledIds = new Set(scheduledHabits.map((h) => h.id))

  let completedScheduledCount = 0
  for (const h of scheduledHabits) {
    if (completedMap.has(h.id)) {
      completedScheduledCount += 1
    }
  }

  // Also include historical completions on that date if any habit was modified
  const extraCompletions = []
  for (const [habitId, comp] of completedMap.entries()) {
    if (!scheduledIds.has(habitId)) {
      extraCompletions.push(comp)
    }
  }

  const totalScheduled = scheduledHabits.length
  const totalCompleted = completedScheduledCount
  const percentage =
    totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0

  let status = 'empty' // 'complete' | 'partial' | 'missed' | 'future' | 'empty'
  if (dateKey > todayKey) {
    status = 'future'
  } else if (totalScheduled === 0 && completedMap.size === 0) {
    status = 'empty'
  } else if (totalScheduled > 0 && totalCompleted === totalScheduled) {
    status = 'complete'
  } else if (totalCompleted > 0 || completedMap.size > 0) {
    status = 'partial'
  } else {
    status = 'missed'
  }

  return {
    dateKey,
    totalScheduled,
    totalCompleted,
    percentage,
    status,
    scheduledHabits,
    completedMap,
    extraCompletions,
  }
}

/**
 * Fair streak calculation:
 * - A successful day = all scheduled habits for that day completed (totalScheduled > 0 && totalCompleted === totalScheduled).
 * - Today only breaks the current streak if today is missed AND yesterday wasn't completed?
 *   Standard fair behavior: If today isn't 100% finished yet, current streak counts consecutive successful days ending yesterday;
 *   if today IS 100% finished, today extends the current streak!
 * - Longest streak preserves the highest consecutive successful days across all tracked history AND stored record.
 */
export function calculateStreaks(habits = [], completions = [], storedLongestRecord = 0, todayKey = getTodayKey()) {
  if (!habits.length) {
    return {
      currentStreak: 0,
      longestStreak: storedLongestRecord || 0,
      totalPerfectDays: 0,
      totalPartialDays: 0,
    }
  }

  const lookup = buildCompletionLookup(completions)

  // Find earliest created_date across habits or completions
  let earliestKey = todayKey
  for (const h of habits) {
    const cd = h.created_date || (h.created_at ? h.created_at.slice(0, 10) : todayKey)
    if (cd < earliestKey) earliestKey = cd
  }
  for (const c of completions) {
    if (c.completion_date < earliestKey) earliestKey = c.completion_date
  }

  const allDays = getDateRangeKeys(earliestKey, todayKey)
  let runningStreak = 0
  let maxStreak = 0
  let totalPerfectDays = 0
  let totalPartialDays = 0

  const dayStatusMap = new Map()

  for (const dateKey of allDays) {
    const stats = getDayStats(dateKey, habits, lookup, todayKey)
    dayStatusMap.set(dateKey, stats)

    if (stats.totalScheduled === 0) {
      // Neutral day (no habits scheduled): does not break streak, does not increment
      continue
    }

    if (stats.status === 'complete') {
      runningStreak += 1
      totalPerfectDays += 1
      if (runningStreak > maxStreak) maxStreak = runningStreak
    } else {
      if (stats.status === 'partial') totalPartialDays += 1
      // Only reset runningStreak if this isn't today (today is still in progress!)
      if (dateKey !== todayKey) {
        runningStreak = 0
      }
    }
  }

  // Calculate current streak walking backwards from today
  let currentStreak = 0
  const todayStats = dayStatusMap.get(todayKey)
  let cursor = todayStats && todayStats.status === 'complete' ? todayKey : addDays(todayKey, -1)

  while (cursor >= earliestKey) {
    const stats = dayStatusMap.get(cursor)
    if (!stats || stats.totalScheduled === 0) {
      cursor = addDays(cursor, -1)
      continue
    }
    if (stats.status === 'complete') {
      currentStreak += 1
      cursor = addDays(cursor, -1)
    } else {
      break
    }
  }

  const longestStreak = Math.max(maxStreak, currentStreak, storedLongestRecord || 0)

  return {
    currentStreak,
    longestStreak,
    totalPerfectDays,
    totalPartialDays,
  }
}

/**
 * Computes rich analytics over a date range [startKey, endKey], clamped to <= todayKey.
 */
export function computeRangeAnalytics(habits = [], categories = [], completions = [], startKey, endKey, todayKey = getTodayKey()) {
  const effectiveEnd = endKey > todayKey ? todayKey : endKey
  const lookup = buildCompletionLookup(completions)
  const dateKeys = getDateRangeKeys(startKey, effectiveEnd)

  const dailySeries = []
  let totalScheduledInstances = 0
  let totalCompletedInstances = 0

  const habitStatsMap = new Map()
  for (const h of habits) {
    habitStatsMap.set(h.id, {
      habit: h,
      scheduled: 0,
      completed: 0,
      rate: 0,
    })
  }

  const categoryMap = new Map()
  for (const c of categories) {
    categoryMap.set(c.id, {
      id: c.id,
      name: c.name,
      color: c.color,
      scheduled: 0,
      completed: 0,
      rate: 0,
    })
  }
  const uncategorized = {
    id: 'uncategorized',
    name: 'Uncategorized',
    color: '#6B7280',
    scheduled: 0,
    completed: 0,
    rate: 0,
  }

  for (const dateKey of dateKeys) {
    const stats = getDayStats(dateKey, habits, lookup, todayKey)
    dailySeries.push({
      dateKey,
      percentage: stats.percentage,
      completed: stats.totalCompleted,
      scheduled: stats.totalScheduled,
      status: stats.status,
    })

    totalScheduledInstances += stats.totalScheduled
    totalCompletedInstances += stats.totalCompleted

    for (const h of stats.scheduledHabits) {
      const hs = habitStatsMap.get(h.id)
      const isDone = stats.completedMap.has(h.id)
      if (hs) {
        hs.scheduled += 1
        if (isDone) hs.completed += 1
      }
      const cat = h.category_id && categoryMap.has(h.category_id)
        ? categoryMap.get(h.category_id)
        : uncategorized
      cat.scheduled += 1
      if (isDone) cat.completed += 1
    }
  }

  const overallPercentage =
    totalScheduledInstances > 0
      ? Math.round((totalCompletedInstances / totalScheduledInstances) * 100)
      : 0

  const habitConsistency = Array.from(habitStatsMap.values())
    .filter((item) => item.scheduled > 0)
    .map((item) => ({
      ...item,
      rate: Math.round((item.completed / item.scheduled) * 100),
    }))
    .sort((a, b) => b.rate - a.rate || b.completed - a.completed)

  const categoryBreakdown = Array.from(categoryMap.values())
    .concat(uncategorized.scheduled > 0 ? [uncategorized] : [])
    .filter((c) => c.scheduled > 0)
    .map((c) => ({
      ...c,
      rate: Math.round((c.completed / c.scheduled) * 100),
    }))
    .sort((a, b) => b.rate - a.rate)

  // Group into weekly buckets
  const weeklyBuckets = []
  for (let i = 0; i < dailySeries.length; i += 7) {
    const slice = dailySeries.slice(i, i + 7)
    const sched = slice.reduce((acc, d) => acc + d.scheduled, 0)
    const comp = slice.reduce((acc, d) => acc + d.completed, 0)
    weeklyBuckets.push({
      label: slice[0]?.dateKey.slice(5) || '',
      startKey: slice[0]?.dateKey,
      endKey: slice[slice.length - 1]?.dateKey,
      scheduled: sched,
      completed: comp,
      percentage: sched > 0 ? Math.round((comp / sched) * 100) : 0,
    })
  }

  // Group into monthly buckets
  const monthlyMap = new Map()
  for (const d of dailySeries) {
    const monthKey = d.dateKey.slice(0, 7)
    if (!monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, { monthKey, scheduled: 0, completed: 0 })
    }
    const m = monthlyMap.get(monthKey)
    m.scheduled += d.scheduled
    m.completed += d.completed
  }
  const monthlyBuckets = Array.from(monthlyMap.values()).map((m) => ({
    ...m,
    percentage: m.scheduled > 0 ? Math.round((m.completed / m.scheduled) * 100) : 0,
  }))

  return {
    dailySeries,
    weeklyBuckets,
    monthlyBuckets,
    overallPercentage,
    totalScheduledInstances,
    totalCompletedInstances,
    habitConsistency,
    mostConsistentHabit: habitConsistency[0] || null,
    leastConsistentHabit: habitConsistency.length > 1 ? habitConsistency[habitConsistency.length - 1] : habitConsistency[0] || null,
    categoryBreakdown,
  }
}

export function getEncouragingMessage(percentage, currentStreak) {
  if (percentage === 100) {
    return currentStreak >= 3
      ? `Every scheduled habit complete — ${currentStreak} days in a row. You’re compounding daily.`
      : 'Every scheduled habit complete today. That’s how 1% better compounds.'
  }
  if (percentage >= 70) {
    return 'Strong momentum today. Finish the remaining habits when you’re ready.'
  }
  if (percentage > 0) {
    return 'You’ve already started today. Small steps forward beat waiting for perfection.'
  }
  return 'A fresh day to become 1% better than yesterday. Start with one small win.'
}
