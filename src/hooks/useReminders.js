import { useEffect, useRef } from 'react'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../context/ToastContext'
import { getTodayKey } from '../utils/dateUtils'
import { isHabitScheduledOnDate } from '../utils/habitAnalytics'

export function requestBrowserNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return Promise.resolve('unsupported')
  }
  if (Notification.permission === 'granted') {
    return Promise.resolve('granted')
  }
  return Notification.requestPermission()
}

export function sendBrowserOrInAppNotification(title, body, toast) {
  let browserSent = false
  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    try {
      new Notification(title, {
        body,
        icon: '/favicon.svg',
      })
      browserSent = true
    } catch {
      browserSent = false
    }
  }
  // Always provide in-app reminder fallback / toast visibility
  if (toast) {
    toast.reminder(title, body)
  }
  return browserSent
}

export function useReminders() {
  const { settings, habits, completionLookup } = useAppData()
  const toast = useToast()
  const firedRef = useRef(new Set())

  useEffect(() => {
    if (!settings?.notifications_enabled) return

    const checkReminders = () => {
      const now = new Date()
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')
      const currentHHMM = `${hh}:${mm}`
      const todayKey = getTodayKey()

      // 1. Morning reminder
      if (
        settings.morning_reminder_enabled &&
        settings.morning_reminder_time === currentHHMM
      ) {
        const key = `morning-${todayKey}-${currentHHMM}`
        if (!firedRef.current.has(key)) {
          firedRef.current.add(key)
          sendBrowserOrInAppNotification(
            '1% BETTER — Morning Check-in',
            'Set your #1 priority and start with a quick morning win.',
            toast
          )
        }
      }

      // 2. Evening review reminder
      if (
        settings.evening_reminder_enabled &&
        settings.evening_reminder_time === currentHHMM
      ) {
        const key = `evening-${todayKey}-${currentHHMM}`
        if (!firedRef.current.has(key)) {
          firedRef.current.add(key)
          sendBrowserOrInAppNotification(
            '1% BETTER — Evening Review',
            'Review your remaining habits and record today’s reflection.',
            toast
          )
        }
      }

      // 3. Individual habit reminders
      const completedToday = completionLookup.get(todayKey) || new Map()
      for (const habit of habits) {
        if (
          habit.is_archived ||
          !habit.is_active ||
          !habit.reminder_enabled ||
          habit.reminder_time !== currentHHMM
        ) {
          continue
        }
        if (!isHabitScheduledOnDate(habit, todayKey)) continue
        if (completedToday.has(habit.id)) continue

        const key = `habit-${habit.id}-${todayKey}-${currentHHMM}`
        if (!firedRef.current.has(key)) {
          firedRef.current.add(key)
          sendBrowserOrInAppNotification(
            `Habit Reminder: ${habit.title}`,
            'Small improvements create big changes.',
            toast
          )
        }
      }
    }

    checkReminders()
    const interval = setInterval(checkReminders, 20000)
    return () => clearInterval(interval)
  }, [settings, habits, completionLookup, toast])
}
