import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  User,
  Moon,
  Sun,
  Sliders,
  Bell,
  Download,
  Upload,
  Trash2,
  AlertTriangle,
  Save,
  FileSpreadsheet,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../context/ToastContext'
import { Card, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import {
  clearAllPersonalData,
  deleteUserAccount,
  exportAllUserData,
  restoreUserDataFromJson,
} from '../services/settingsService'
import { signOut } from '../services/authService'
import {
  requestBrowserNotificationPermission,
  sendBrowserOrInAppNotification,
} from '../hooks/useReminders'

export function SettingsPage() {
  const { user } = useAuth()
  const {
    profile,
    settings,
    completions,
    saveProfile,
    saveSettings,
    refreshAllData,
  } = useAppData()
  const toast = useToast()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const [displayName, setDisplayName] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [formSettings, setFormSettings] = useState(settings)
  const [savingPrefs, setSavingPrefs] = useState(false)

  const [exporting, setExporting] = useState(false)
  const [restoring, setRestoring] = useState(false)

  const [clearModalOpen, setClearModalOpen] = useState(false)
  const [clearing, setClearing] = useState(false)

  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deletingAccount, setDeletingAccount] = useState(false)

  useEffect(() => {
    setDisplayName(profile?.display_name || '')
  }, [profile])

  useEffect(() => {
    setFormSettings(settings)
  }, [settings])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      await saveProfile({ display_name: displayName.trim() })
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSavePreferences = async (e) => {
    e.preventDefault()
    setSavingPrefs(true)
    try {
      await saveSettings({
        theme: formSettings.theme,
        daily_target_percentage: Number(formSettings.daily_target_percentage),
        daily_focus_target_minutes: Number(formSettings.daily_focus_target_minutes),
        week_start_day: Number(formSettings.week_start_day),
        date_format: formSettings.date_format,
        notifications_enabled: Boolean(formSettings.notifications_enabled),
        morning_reminder_enabled: Boolean(formSettings.morning_reminder_enabled),
        morning_reminder_time: formSettings.morning_reminder_time,
        evening_reminder_enabled: Boolean(formSettings.evening_reminder_enabled),
        evening_reminder_time: formSettings.evening_reminder_time,
      })
      toast.success('Preferences saved')
    } finally {
      setSavingPrefs(false)
    }
  }

  const handleToggleNotifications = async () => {
    const next = !formSettings.notifications_enabled
    if (next) {
      const perm = await requestBrowserNotificationPermission()
      if (perm !== 'granted') {
        toast.info(
          'In-app reminders enabled',
          'Browser permission was not granted; in-app alerts will still notify you while the tab is open.'
        )
      } else {
        toast.success('Browser notifications enabled')
      }
    }
    const updated = { ...formSettings, notifications_enabled: next }
    setFormSettings(updated)
    await saveSettings({ notifications_enabled: next })
  }

  const handleExportJson = async () => {
    setExporting(true)
    try {
      const bundle = await exportAllUserData(user.id)
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `1percent-better-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('JSON backup exported')
    } catch (err) {
      toast.error('Export failed', err.message)
    } finally {
      setExporting(false)
    }
  }

  const handleExportCsv = () => {
    const headers = [
      'completion_date',
      'habit_title',
      'category',
      'target',
      'completed',
      'completed_at',
    ]
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`
    const rows = completions.map((c) =>
      [
        c.completion_date,
        c.habit_title_snapshot,
        c.category_name_snapshot,
        c.target_snapshot,
        c.completed ? 'true' : 'false',
        c.completed_at,
      ]
        .map(escapeCsv)
        .join(',')
    )
    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `1percent-better-habits-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Habit CSV exported', `${completions.length} completion records included.`)
  }

  const handleRestoreJson = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setRestoring(true)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      await restoreUserDataFromJson(user.id, parsed)
      await refreshAllData()
      toast.success('Backup restored successfully')
    } catch (err) {
      toast.error('Restore failed', err.message || 'Invalid JSON backup file.')
    } finally {
      setRestoring(false)
      e.target.value = ''
    }
  }

  const handleClearPersonalData = async () => {
    setClearing(true)
    try {
      await clearAllPersonalData()
      await refreshAllData()
      setClearModalOpen(false)
      toast.info('Personal data cleared')
      navigate('/onboarding', { replace: true })
    } catch (err) {
      toast.error('Failed to clear data', err.message)
    } finally {
      setClearing(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return
    setDeletingAccount(true)
    try {
      await deleteUserAccount()
      await signOut().catch(() => {})
      toast.info('Account deleted')
      navigate('/login', { replace: true })
    } catch (err) {
      toast.error('Account deletion failed', err.message)
    } finally {
      setDeletingAccount(false)
    }
  }

  const browserSupport =
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">Settings</h1>
        <p className="text-xs text-text-secondary mt-1">
          Manage your profile, appearance, reminders, and full data portability.
        </p>
      </div>

      {/* Profile */}
      <Card>
        <CardHeader
          title="Profile"
          subtitle="Your personal identity across devices"
          action={<User className="w-4 h-4 text-accent" />}
        />
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full h-9 px-3 rounded-lg bg-elevated/50 border border-border text-sm text-text-muted cursor-not-allowed"
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span>
              Account created: {user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}
            </span>
            <Button type="submit" size="sm" loading={savingProfile}>
              <Save className="w-3.5 h-3.5" />
              <span>Save Profile</span>
            </Button>
          </div>
        </form>
      </Card>

      {/* Appearance & Preferences */}
      <Card>
        <CardHeader
          title="Appearance & Preferences"
          subtitle="Customize theme, targets, calendar start day, and date display"
          action={<Sliders className="w-4 h-4 text-accent" />}
        />
        <form onSubmit={handleSavePreferences} className="space-y-5">
          {/* Theme */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-elevated border border-border">
            <div>
              <p className="text-sm font-medium text-text-primary">Theme Mode</p>
              <p className="text-xs text-text-secondary">Default deep charcoal dark mode or clean light mode</p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-surface border border-border">
              <button
                type="button"
                onClick={() => {
                  setFormSettings((s) => ({ ...s, theme: 'dark' }))
                  saveSettings({ theme: 'dark' })
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  formSettings.theme === 'dark'
                    ? 'bg-accent text-neutral-950 font-semibold'
                    : 'text-text-secondary'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormSettings((s) => ({ ...s, theme: 'light' }))
                  saveSettings({ theme: 'light' })
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  formSettings.theme === 'light'
                    ? 'bg-accent text-neutral-950 font-semibold'
                    : 'text-text-secondary'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Daily Completion Target (%)
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={formSettings.daily_target_percentage}
                onChange={(e) =>
                  setFormSettings((s) => ({ ...s, daily_target_percentage: e.target.value }))
                }
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Daily Focus Goal (minutes)
              </label>
              <input
                type="number"
                min={5}
                max={720}
                value={formSettings.daily_focus_target_minutes}
                onChange={(e) =>
                  setFormSettings((s) => ({ ...s, daily_focus_target_minutes: e.target.value }))
                }
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Week Start Day
              </label>
              <select
                value={formSettings.week_start_day}
                onChange={(e) =>
                  setFormSettings((s) => ({ ...s, week_start_day: Number(e.target.value) }))
                }
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              >
                <option value={1}>Monday</option>
                <option value={0}>Sunday</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Date Format
              </label>
              <select
                value={formSettings.date_format}
                onChange={(e) =>
                  setFormSettings((s) => ({ ...s, date_format: e.target.value }))
                }
                className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
              >
                <option value="MMM d, yyyy">Dec 22, 2026</option>
                <option value="dd/MM/yyyy">22/12/2026</option>
                <option value="MM/dd/yyyy">12/22/2026</option>
                <option value="yyyy-MM-dd">2026-12-22</option>
              </select>
            </div>
          </div>

          {/* Reminders */}
          <div className="p-4 rounded-xl bg-elevated border border-border space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-accent" />
                <div>
                  <p className="text-sm font-medium text-text-primary">Reminders & Notifications</p>
                  <p className="text-[11px] text-text-muted">
                    Browser permission: <span className="font-medium text-text-secondary">{browserSupport}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    sendBrowserOrInAppNotification(
                      '1% BETTER Test Reminder',
                      'Consistency beats motivation.',
                      toast
                    )
                  }
                >
                  Test Alert
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={formSettings.notifications_enabled ? 'primary' : 'secondary'}
                  onClick={handleToggleNotifications}
                >
                  {formSettings.notifications_enabled ? 'Enabled' : 'Enable'}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-text-primary">
                  <input
                    type="checkbox"
                    checked={formSettings.morning_reminder_enabled}
                    onChange={(e) =>
                      setFormSettings((s) => ({ ...s, morning_reminder_enabled: e.target.checked }))
                    }
                    className="accent-[#22C55E]"
                  />
                  Morning reminder
                </label>
                <input
                  type="time"
                  value={formSettings.morning_reminder_time}
                  onChange={(e) =>
                    setFormSettings((s) => ({ ...s, morning_reminder_time: e.target.value }))
                  }
                  className="h-8 px-2 rounded bg-surface border border-border text-xs text-text-primary"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-text-primary">
                  <input
                    type="checkbox"
                    checked={formSettings.evening_reminder_enabled}
                    onChange={(e) =>
                      setFormSettings((s) => ({ ...s, evening_reminder_enabled: e.target.checked }))
                    }
                    className="accent-[#22C55E]"
                  />
                  Evening review reminder
                </label>
                <input
                  type="time"
                  value={formSettings.evening_reminder_time}
                  onChange={(e) =>
                    setFormSettings((s) => ({ ...s, evening_reminder_time: e.target.value }))
                  }
                  className="h-8 px-2 rounded bg-surface border border-border text-xs text-text-primary"
                />
              </div>
            </div>

            <p className="text-[11px] text-text-muted leading-relaxed">
              Note: Browser Notification API reminders require your permission and work while a 1% BETTER browser tab is open. In-app reminder banners act as a built-in fallback.
            </p>
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={savingPrefs}>
              <Save className="w-4 h-4" />
              <span>Save Preferences</span>
            </Button>
          </div>
        </form>
      </Card>

      {/* Data Management */}
      <Card>
        <CardHeader
          title="Data Management"
          subtitle="Export, restore, or clear your personal Supabase records"
        />
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Button variant="secondary" onClick={handleExportJson} loading={exporting}>
              <Download className="w-4 h-4" />
              <span>Export JSON Backup</span>
            </Button>

            <Button variant="secondary" onClick={handleExportCsv}>
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Habits CSV</span>
            </Button>

            <Button
              variant="secondary"
              loading={restoring}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-4 h-4" />
              <span>Restore JSON Backup</span>
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreJson}
              className="hidden"
            />
          </div>

          <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-text-primary">Clear Personal Data</p>
              <p className="text-xs text-text-secondary">
                Removes all habits, logs, goals, journal entries, and focus sessions while keeping your account.
              </p>
            </div>
            <Button variant="danger" size="sm" onClick={() => setClearModalOpen(true)}>
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Data</span>
            </Button>
          </div>

          <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-red-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Delete Account</span>
              </p>
              <p className="text-xs text-text-secondary">
                Permanently deletes your authentication account and every associated record.
              </p>
            </div>
            <Button variant="danger" size="sm" onClick={() => setDeleteModalOpen(true)}>
              Delete Account
            </Button>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        onConfirm={handleClearPersonalData}
        title="Clear all personal growth data?"
        description="This will permanently delete your habits, completions, goals, journal entries, focus sessions, and bad habit logs. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Yes, Clear All Data"
        loading={clearing}
      />

      {deleteModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setDeleteModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface border border-border-strong rounded-2xl p-6 space-y-4 shadow-popover"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-red-400">Delete Account Permanently</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              This action cannot be undone. Type <strong className="text-text-primary">DELETE</strong> below to confirm permanent account removal.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE"
              className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                disabled={deleteConfirmText !== 'DELETE'}
                loading={deletingAccount}
                onClick={handleDeleteAccount}
              >
                Delete Forever
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
