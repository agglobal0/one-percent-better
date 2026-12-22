import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'
import {
  archiveHabit,
  createCategory,
  createHabit,
  deleteCategory,
  fetchCategories,
  fetchHabitCompletions,
  fetchHabits,
  reorderHabits,
  seedOnboardingData,
  setHabitCompletion,
  updateCategory,
  updateHabit,
} from '../services/habitService'
import {
  archiveBadHabit,
  createBadHabit,
  createFocusSession,
  createGoal,
  deleteDailyPriority,
  deleteGoal,
  deleteJournalEntry,
  fetchBadHabitLogs,
  fetchBadHabits,
  fetchDailyPriorities,
  fetchFocusSessions,
  fetchGoals,
  fetchJournalEntries,
  updateBadHabit,
  updateGoal,
  upsertBadHabitLog,
  upsertDailyPriority,
  upsertJournalEntry,
} from '../services/growthService'
import {
  fetchProfileAndSettings,
  updateProfile,
  updateUserSettings,
} from '../services/settingsService'
import { getTodayKey } from '../utils/dateUtils'
import { buildCompletionLookup, calculateStreaks, getDayStats } from '../utils/habitAnalytics'

const AppDataContext = createContext(null)

export function AppDataProvider({ children }) {
  const { user, isConfigured } = useAuth()
  const toast = useToast()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [profile, setProfile] = useState(null)
  const [settings, setSettings] = useState({
    theme: 'dark',
    daily_target_percentage: 100,
    daily_focus_target_minutes: 60,
    week_start_day: 1,
    date_format: 'MMM d, yyyy',
    notifications_enabled: false,
    morning_reminder_enabled: false,
    morning_reminder_time: '08:00',
    evening_reminder_enabled: false,
    evening_reminder_time: '21:00',
  })

  const [categories, setCategories] = useState([])
  const [habits, setHabits] = useState([])
  const [completions, setCompletions] = useState([])
  const [dailyPriorities, setDailyPriorities] = useState([])
  const [goals, setGoals] = useState([])
  const [journalEntries, setJournalEntries] = useState([])
  const [focusSessions, setFocusSessions] = useState([])
  const [badHabits, setBadHabits] = useState([])
  const [badHabitLogs, setBadHabitLogs] = useState([])

  // Apply theme class to <html>
  useEffect(() => {
    const theme = settings?.theme === 'light' ? 'light' : 'dark'
    const root = document.documentElement
    root.classList.remove('dark', 'light')
    root.classList.add(theme)
  }, [settings?.theme])

  const loadAllData = useCallback(async () => {
    if (!user || !isConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [
        profSet,
        cats,
        habs,
        comps,
        priorities,
        goalList,
        journals,
        sessions,
        badList,
        badLogs,
      ] = await Promise.all([
        fetchProfileAndSettings(
          user.id,
          user.email || '',
          user.user_metadata?.display_name || ''
        ),
        fetchCategories(user.id),
        fetchHabits(user.id),
        fetchHabitCompletions(user.id),
        fetchDailyPriorities(user.id),
        fetchGoals(user.id),
        fetchJournalEntries(user.id),
        fetchFocusSessions(user.id),
        fetchBadHabits(user.id),
        fetchBadHabitLogs(user.id),
      ])

      setProfile(profSet.profile)
      if (profSet.settings) setSettings(profSet.settings)
      setCategories(cats)
      setHabits(habs)
      setCompletions(comps)
      setDailyPriorities(priorities)
      setGoals(goalList)
      setJournalEntries(journals)
      setFocusSessions(sessions)
      setBadHabits(badList)
      setBadHabitLogs(badLogs)
    } catch (err) {
      console.error('Failed to load user data:', err)
      setError(err.message || 'Unable to load your workspace data.')
      toast.error('Sync issue', err.message || 'Failed to load data from Supabase.')
    } finally {
      setLoading(false)
    }
  }, [user, isConfigured]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (user) {
      loadAllData()
    } else {
      setProfile(null)
      setCategories([])
      setHabits([])
      setCompletions([])
      setDailyPriorities([])
      setGoals([])
      setJournalEntries([])
      setFocusSessions([])
      setBadHabits([])
      setBadHabitLogs([])
      setLoading(false)
    }
  }, [user, loadAllData])

  // Computed streak & today summary
  const todayKey = getTodayKey()
  const completionLookup = useMemo(() => buildCompletionLookup(completions), [completions])
  const streaks = useMemo(
    () => calculateStreaks(habits, completions, profile?.longest_streak_record || 0, todayKey),
    [habits, completions, profile?.longest_streak_record, todayKey]
  )

  // Persist new longest streak record when exceeded
  useEffect(() => {
    if (!user || !profile) return
    if (streaks.longestStreak > (profile.longest_streak_record || 0)) {
      updateProfile(user.id, { longest_streak_record: streaks.longestStreak })
        .then((updated) => setProfile(updated))
        .catch(() => {})
    }
  }, [streaks.longestStreak, profile, user])

  // --- Habit & Category Actions with optimistic rollback ---
  const toggleHabit = useCallback(
    async (habit, dateKey = getTodayKey()) => {
      if (!user) return
      const catName =
        categories.find((c) => c.id === habit.category_id)?.name || 'Uncategorized'
      const existing = completions.find(
        (c) => c.habit_id === habit.id && c.completion_date === dateKey && c.completed
      )
      const shouldComplete = !existing
      const prevCompletions = completions

      // Optimistic state update
      let nextCompletions
      if (shouldComplete) {
        const optimisticRow = {
          id: `temp-${habit.id}-${dateKey}`,
          user_id: user.id,
          habit_id: habit.id,
          completion_date: dateKey,
          completed: true,
          completed_value: habit.target_value ?? null,
          habit_title_snapshot: habit.title,
          category_name_snapshot: catName,
          target_snapshot:
            habit.target_value != null && habit.target_unit
              ? `${habit.target_value} ${habit.target_unit}`
              : '',
          completed_at: new Date().toISOString(),
        }
        nextCompletions = [
          optimisticRow,
          ...completions.filter(
            (c) => !(c.habit_id === habit.id && c.completion_date === dateKey)
          ),
        ]
      } else {
        nextCompletions = completions.filter(
          (c) => !(c.habit_id === habit.id && c.completion_date === dateKey)
        )
      }
      setCompletions(nextCompletions)

      try {
        const saved = await setHabitCompletion(user.id, habit, catName, dateKey, shouldComplete)
        if (shouldComplete && saved) {
          setCompletions((curr) =>
            curr.map((c) =>
              c.habit_id === habit.id && c.completion_date === dateKey ? saved : c
            )
          )
          // Check if day just reached 100%
          const nextLookup = buildCompletionLookup(nextCompletions)
          const stats = getDayStats(dateKey, habits, nextLookup, getTodayKey())
          if (dateKey === getTodayKey() && stats.totalScheduled > 0 && stats.totalCompleted === stats.totalScheduled) {
            toast.success(
              '100% Completed Today!',
              'Every scheduled habit is done. You became 1% better today.'
            )
          }
        }
      } catch (err) {
        setCompletions(prevCompletions)
        toast.error('Could not save habit update', err.message)
      }
    },
    [user, categories, completions, habits, toast]
  )

  const addHabit = useCallback(
    async (payload) => {
      const created = await createHabit(user.id, {
        ...payload,
        sort_order: habits.filter((h) => !h.is_archived).length,
      })
      setHabits((prev) => [...prev, created])
      toast.success('Habit added', `"${created.title}" is now part of your routine.`)
      return created
    },
    [user, habits, toast]
  )

  const editHabit = useCallback(
    async (habitId, payload) => {
      const current = habits.find((h) => h.id === habitId)
      const updated = await updateHabit(habitId, user.id, payload, current)
      setHabits((prev) => prev.map((h) => (h.id === habitId ? updated : h)))
      toast.success('Habit updated', `"${updated.title}" saved.`)
      return updated
    },
    [user, habits, toast]
  )

  const removeHabit = useCallback(
    async (habit) => {
      const completedToday = Boolean(completionLookup.get(getTodayKey())?.has(habit.id))
      const archived = await archiveHabit(habit.id, user.id, habit, completedToday)
      setHabits((prev) => prev.map((h) => (h.id === habit.id ? archived : h)))
      toast.info(
        'Habit archived',
        'Removed from active list while preserving all historical completion records.'
      )
      return archived
    },
    [user, completionLookup, toast]
  )

  const reorderHabitList = useCallback(
    async (orderedActiveHabits) => {
      const prevHabits = habits
      const orderMap = new Map(orderedActiveHabits.map((h, i) => [h.id, i]))
      setHabits((curr) =>
        curr
          .map((h) => (orderMap.has(h.id) ? { ...h, sort_order: orderMap.get(h.id) } : h))
          .sort((a, b) => a.sort_order - b.sort_order)
      )
      try {
        await reorderHabits(user.id, orderedActiveHabits)
      } catch (err) {
        setHabits(prevHabits)
        toast.error('Failed to reorder habits', err.message)
      }
    },
    [user, habits, toast]
  )

  const addCategory = useCallback(
    async (payload) => {
      const created = await createCategory(user.id, {
        ...payload,
        sort_order: categories.length + 1,
      })
      setCategories((prev) => [...prev, created])
      toast.success('Category added', created.name)
      return created
    },
    [user, categories.length, toast]
  )

  const editCategory = useCallback(
    async (categoryId, payload) => {
      const updated = await updateCategory(categoryId, user.id, payload)
      setCategories((prev) => prev.map((c) => (c.id === categoryId ? updated : c)))
      toast.success('Category updated', updated.name)
      return updated
    },
    [user, toast]
  )

  const removeCategory = useCallback(
    async (categoryId) => {
      await deleteCategory(categoryId, user.id)
      setCategories((prev) => prev.filter((c) => c.id !== categoryId))
      setHabits((prev) =>
        prev.map((h) => (h.category_id === categoryId ? { ...h, category_id: null } : h))
      )
      toast.info('Category deleted')
    },
    [user, toast]
  )

  // --- Daily Priority (MIT) ---
  const savePriority = useCallback(
    async (dateKey, title, isCompleted = false) => {
      const saved = await upsertDailyPriority(user.id, dateKey, title, isCompleted)
      setDailyPriorities((prev) => [
        saved,
        ...prev.filter((p) => p.priority_date !== dateKey),
      ])
      return saved
    },
    [user]
  )

  const removePriority = useCallback(
    async (dateKey) => {
      await deleteDailyPriority(user.id, dateKey)
      setDailyPriorities((prev) => prev.filter((p) => p.priority_date !== dateKey))
    },
    [user]
  )

  // --- Goals ---
  const addGoal = useCallback(
    async (payload) => {
      const created = await createGoal(user.id, payload)
      setGoals((prev) => [created, ...prev])
      toast.success('Goal created', created.title)
      return created
    },
    [user, toast]
  )

  const editGoal = useCallback(
    async (goalId, payload) => {
      const updated = await updateGoal(goalId, user.id, payload)
      setGoals((prev) => prev.map((g) => (g.id === goalId ? updated : g)))
      return updated
    },
    [user]
  )

  const removeGoal = useCallback(
    async (goalId) => {
      await deleteGoal(goalId, user.id)
      setGoals((prev) => prev.filter((g) => g.id !== goalId))
      toast.info('Goal deleted')
    },
    [user, toast]
  )

  // --- Journal ---
  const saveJournal = useCallback(
    async (payload) => {
      const saved = await upsertJournalEntry(user.id, payload)
      setJournalEntries((prev) => {
        const filtered = prev.filter((e) => e.entry_date !== saved.entry_date)
        return [saved, ...filtered].sort((a, b) => b.entry_date.localeCompare(a.entry_date))
      })
      toast.success('Reflection saved', 'Your journal entry is securely synced.')
      return saved
    },
    [user, toast]
  )

  const removeJournal = useCallback(
    async (entryId) => {
      await deleteJournalEntry(entryId, user.id)
      setJournalEntries((prev) => prev.filter((e) => e.id !== entryId))
      toast.info('Journal entry deleted')
    },
    [user, toast]
  )

  // --- Focus Sessions ---
  const logFocusSession = useCallback(
    async (payload) => {
      const created = await createFocusSession(user.id, payload)
      setFocusSessions((prev) => [created, ...prev])
      toast.success(
        payload.session_type === 'focus' ? 'Focus session logged!' : 'Break complete!',
        `${created.actual_minutes} minutes saved.`
      )
      return created
    },
    [user, toast]
  )

  // --- Bad Habits ---
  const addBadHabit = useCallback(
    async (payload) => {
      const created = await createBadHabit(user.id, payload)
      setBadHabits((prev) => [...prev, created])
      toast.success('Tracker added', created.title)
      return created
    },
    [user, toast]
  )

  const editBadHabit = useCallback(
    async (id, payload) => {
      const updated = await updateBadHabit(id, user.id, payload)
      setBadHabits((prev) => prev.map((b) => (b.id === id ? updated : b)))
      toast.success('Updated', updated.title)
      return updated
    },
    [user, toast]
  )

  const removeBadHabit = useCallback(
    async (id) => {
      const archived = await archiveBadHabit(id, user.id)
      setBadHabits((prev) => prev.map((b) => (b.id === id ? archived : b)))
      toast.info('Bad habit archived')
    },
    [user, toast]
  )

  const logBadHabitDay = useCallback(
    async (payload) => {
      const saved = await upsertBadHabitLog(user.id, payload)
      setBadHabitLogs((prev) => [
        saved,
        ...prev.filter(
          (l) => !(l.bad_habit_id === saved.bad_habit_id && l.log_date === saved.log_date)
        ),
      ])
      return saved
    },
    [user]
  )

  // --- Settings & Profile & Onboarding ---
  const saveSettings = useCallback(
    async (payload) => {
      const prev = settings
      setSettings((curr) => ({ ...curr, ...payload }))
      try {
        const updated = await updateUserSettings(user.id, payload)
        setSettings(updated)
        return updated
      } catch (err) {
        setSettings(prev)
        toast.error('Failed to save settings', err.message)
        throw err
      }
    },
    [user, settings, toast]
  )

  const saveProfile = useCallback(
    async (payload) => {
      const updated = await updateProfile(user.id, payload)
      setProfile(updated)
      toast.success('Profile updated')
      return updated
    },
    [user, toast]
  )

  const completeOnboarding = useCallback(
    async ({ selectedCategories, selectedHabitsBySlug, settingsPatch }) => {
      const { categories: seededCats, habits: seededHabits } = await seedOnboardingData(
        user.id,
        selectedCategories,
        selectedHabitsBySlug
      )
      if (settingsPatch) {
        const updatedSettings = await updateUserSettings(user.id, settingsPatch)
        setSettings(updatedSettings)
      }
      const updatedProfile = await updateProfile(user.id, { onboarding_completed: true })
      setProfile(updatedProfile)
      setCategories((prev) => {
        const existingIds = new Set(prev.map((c) => c.id))
        return [...prev, ...seededCats.filter((c) => !existingIds.has(c.id))]
      })
      setHabits((prev) => [...prev, ...seededHabits])
      toast.success('Welcome to 1% BETTER!', 'Your personal operating system is ready.')
    },
    [user, toast]
  )

  return (
    <AppDataContext.Provider
      value={{
        loading,
        error,
        refreshAllData: loadAllData,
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
        badHabits,
        badHabitLogs,
        toggleHabit,
        addHabit,
        editHabit,
        removeHabit,
        reorderHabitList,
        addCategory,
        editCategory,
        removeCategory,
        savePriority,
        removePriority,
        addGoal,
        editGoal,
        removeGoal,
        saveJournal,
        removeJournal,
        logFocusSession,
        addBadHabit,
        editBadHabit,
        removeBadHabit,
        logBadHabitDay,
        saveSettings,
        saveProfile,
        completeOnboarding,
      }}
    >
      {children}
    </AppDataContext.Provider>
  )
}

export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider')
  return ctx
}
