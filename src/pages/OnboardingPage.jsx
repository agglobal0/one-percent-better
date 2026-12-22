import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUp,
  ArrowRight,
  ArrowLeft,
  Plus,
  Bell,
  Target,
  Check,
  Sparkles,
} from 'lucide-react'
import { DEFAULT_CATEGORIES, CATEGORY_COLORS } from '../utils/constants'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../context/ToastContext'
import { requestBrowserNotificationPermission } from '../hooks/useReminders'

export function OnboardingPage() {
  const { completeOnboarding } = useAppData()
  const toast = useToast()
  const navigate = useNavigate()

  const [step, setStep] = useState(1) // 1: Welcome, 2: Categories & Habits, 3: Targets & Reminders
  const [categoriesList, setCategoriesList] = useState(() =>
    DEFAULT_CATEGORIES.map((c) => ({ ...c, enabled: true }))
  )

  // Light sensible starter selection (users are free to pick any subset or none)
  const [selectedHabits, setSelectedHabits] = useState(() => {
    const map = {}
    DEFAULT_CATEGORIES.forEach((c) => {
      map[c.slug] = c.habits.slice(0, 2).map((h) => h.title)
    })
    return map
  })

  const [customCatName, setCustomCatName] = useState('')
  const [customCatColor, setCustomCatColor] = useState(CATEGORY_COLORS[0])

  const [dailyTargetPct, setDailyTargetPct] = useState(100)
  const [focusTargetMin, setFocusTargetMin] = useState(60)
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)
  const [morningEnabled, setMorningEnabled] = useState(true)
  const [morningTime, setMorningTime] = useState('08:00')
  const [eveningEnabled, setEveningEnabled] = useState(true)
  const [eveningTime, setEveningTime] = useState('21:00')
  const [submitting, setSubmitting] = useState(false)

  const toggleCategory = (slug) => {
    setCategoriesList((prev) =>
      prev.map((c) => (c.slug === slug ? { ...c, enabled: !c.enabled } : c))
    )
  }

  const toggleHabit = (slug, title) => {
    setSelectedHabits((prev) => {
      const current = prev[slug] || []
      const exists = current.includes(title)
      return {
        ...prev,
        [slug]: exists ? current.filter((t) => t !== title) : [...current, title],
      }
    })
  }

  const selectAllInCategory = (cat) => {
    setSelectedHabits((prev) => ({
      ...prev,
      [cat.slug]: cat.habits.map((h) => h.title),
    }))
  }

  const clearCategorySelection = (slug) => {
    setSelectedHabits((prev) => ({
      ...prev,
      [slug]: [],
    }))
  }

  const handleAddCustomCategory = (e) => {
    e.preventDefault()
    const trimmed = customCatName.trim()
    if (!trimmed) return
    const slug = `${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`
    setCategoriesList((prev) => [
      ...prev,
      {
        slug,
        name: trimmed,
        color: customCatColor,
        icon: 'Layers',
        sort_order: prev.length + 1,
        habits: [],
        enabled: true,
      },
    ])
    setSelectedHabits((prev) => ({ ...prev, [slug]: [] }))
    setCustomCatName('')
  }

  const handleEnableNotifications = async () => {
    const res = await requestBrowserNotificationPermission()
    if (res === 'granted') {
      setNotificationsEnabled(true)
      toast.success('Browser notifications enabled')
    } else if (res === 'unsupported') {
      setNotificationsEnabled(true)
      toast.info('In-app reminders enabled', 'Your browser does not support native notifications.')
    } else {
      setNotificationsEnabled(true)
      toast.info('In-app reminders enabled', 'Permission was blocked; in-app alerts will still work while open.')
    }
  }

  const totalSelectedHabits = categoriesList
    .filter((c) => c.enabled)
    .reduce((acc, c) => acc + (selectedHabits[c.slug]?.length || 0), 0)

  const handleFinish = async () => {
    setSubmitting(true)
    try {
      const enabledCategories = categoriesList.filter((c) => c.enabled)
      const habitsBySlug = {}
      for (const cat of enabledCategories) {
        const chosenTitles = selectedHabits[cat.slug] || []
        habitsBySlug[cat.slug] = cat.habits.filter((h) => chosenTitles.includes(h.title))
      }

      await completeOnboarding({
        selectedCategories: enabledCategories,
        selectedHabitsBySlug: habitsBySlug,
        settingsPatch: {
          daily_target_percentage: Number(dailyTargetPct) || 100,
          daily_focus_target_minutes: Number(focusTargetMin) || 60,
          notifications_enabled: notificationsEnabled,
          morning_reminder_enabled: notificationsEnabled && morningEnabled,
          morning_reminder_time: morningTime,
          evening_reminder_enabled: notificationsEnabled && eveningEnabled,
          evening_reminder_time: eveningTime,
        },
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      toast.error('Setup failed', err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-text-primary py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        {/* Top Progress Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight">1% BETTER</span>
              <span className="block text-[11px] text-text-muted">First-Time Setup</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            {[1, 2, 3].map((s) => (
              <span
                key={s}
                className={`px-2.5 py-1 rounded-full border ${
                  step === s
                    ? 'bg-accent/15 border-accent/35 text-accent font-medium'
                    : step > s
                    ? 'bg-elevated border-border text-text-primary'
                    : 'border-border text-text-muted'
                }`}
              >
                Step {s} of 3
              </span>
            ))}
          </div>
        </div>

        {/* Step 1: Welcome */}
        {step === 1 ? (
          <Card className="p-8 sm:p-10 text-center max-w-2xl mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent mx-auto mb-5">
              <Sparkles className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary mb-4">
              Welcome to 1% BETTER.
            </h1>
            <p className="text-base text-text-secondary leading-relaxed max-w-lg mx-auto mb-2">
              You don’t need to change your entire life in one day.
            </p>
            <p className="text-base text-text-primary font-medium leading-relaxed max-w-lg mx-auto mb-8">
              You only need to improve a little every day.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left mb-8">
              {[
                { title: 'Build Consistency', desc: 'Pick realistic daily habits across 6 life pillars.' },
                { title: 'Track Honestly', desc: 'Fair streaks, full calendar history, zero fake numbers.' },
                { title: 'Reflect & Focus', desc: 'Daily journal, goals, focus timer, and habit reduction.' },
              ].map((item) => (
                <div key={item.title} className="p-3.5 rounded-xl bg-elevated border border-border">
                  <p className="text-xs font-semibold text-text-primary">{item.title}</p>
                  <p className="text-xs text-text-secondary mt-1 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>

            <Button size="lg" onClick={() => setStep(2)}>
              <span>Choose your starting habits</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Card>
        ) : null}

        {/* Step 2: Categories & Habits */}
        {step === 2 ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-text-primary">Choose your starting habits</h2>
                <p className="text-xs text-text-secondary mt-1">
                  Start light or customize freely. You can add, edit, or disable any habit later. ({totalSelectedHabits} selected)
                </p>
              </div>
              <form onSubmit={handleAddCustomCategory} className="flex items-center gap-2">
                <input
                  type="text"
                  value={customCatName}
                  onChange={(e) => setCustomCatName(e.target.value)}
                  placeholder="Add custom category..."
                  className="h-9 px-3 rounded-lg bg-elevated border border-border text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
                <input
                  type="color"
                  value={customCatColor}
                  onChange={(e) => setCustomCatColor(e.target.value)}
                  aria-label="Category color"
                  className="w-9 h-9 rounded-lg bg-elevated border border-border p-1 cursor-pointer"
                />
                <Button type="submit" size="sm" variant="secondary">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </Button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categoriesList.map((cat) => {
                const chosen = selectedHabits[cat.slug] || []
                return (
                  <Card
                    key={cat.slug}
                    className={`p-4 transition-opacity ${cat.enabled ? 'opacity-100' : 'opacity-50'}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                        >
                          <CategoryIcon name={cat.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-text-primary truncate">{cat.name}</h3>
                          <p className="text-[11px] text-text-muted">
                            {cat.enabled ? `${chosen.length} of ${cat.habits.length} selected` : 'Category excluded'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCategory(cat.slug)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                          cat.enabled
                            ? 'bg-accent/10 border-accent/30 text-accent'
                            : 'bg-elevated border-border text-text-muted'
                        }`}
                      >
                        {cat.enabled ? 'Included' : 'Excluded'}
                      </button>
                    </div>

                    {cat.enabled && cat.habits.length > 0 ? (
                      <>
                        <div className="flex items-center gap-2 mb-2.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => selectAllInCategory(cat)}
                            className="text-text-secondary hover:text-accent transition-colors"
                          >
                            Select all
                          </button>
                          <span className="text-text-muted">·</span>
                          <button
                            type="button"
                            onClick={() => clearCategorySelection(cat.slug)}
                            className="text-text-secondary hover:text-text-primary transition-colors"
                          >
                            Clear
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          {cat.habits.map((h) => {
                            const isSelected = chosen.includes(h.title)
                            return (
                              <button
                                key={h.title}
                                type="button"
                                onClick={() => toggleHabit(cat.slug, h.title)}
                                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                                  isSelected
                                    ? 'bg-accent/10 border-accent/30 text-text-primary'
                                    : 'bg-elevated/60 border-border text-text-secondary hover:border-border-strong'
                                }`}
                              >
                                <span className="truncate">{h.title}</span>
                                <span
                                  className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                                    isSelected ? 'bg-accent text-neutral-950' : 'border border-border-strong'
                                  }`}
                                >
                                  {isSelected ? <Check className="w-3 h-3 stroke-[3]" /> : null}
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      </>
                    ) : null}
                  </Card>
                )
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button variant="secondary" onClick={() => setStep(1)}>
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </Button>
              <Button onClick={() => setStep(3)}>
                <span>Next: Targets & Reminders</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : null}

        {/* Step 3: Daily Targets & Reminders */}
        {step === 3 ? (
          <Card className="p-6 sm:p-8 max-w-2xl mx-auto space-y-6">
            <div>
              <h2 className="text-xl font-bold text-text-primary">Set your targets & reminders</h2>
              <p className="text-xs text-text-secondary mt-1">
                Everything here can be fine-tuned anytime in Settings.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-elevated border border-border">
                <div className="flex items-center gap-2 text-xs font-semibold text-text-primary mb-2">
                  <Target className="w-4 h-4 text-accent" />
                  <span>Daily habit completion goal (%)</span>
                </div>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={dailyTargetPct}
                  onChange={(e) => setDailyTargetPct(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-surface border border-border text-sm text-text-primary focus:outline-none focus:border-accent"
                />
                <p className="text-[11px] text-text-muted mt-1.5">Recommended: 80%–100%</p>
              </div>

              <div className="p-4 rounded-xl bg-elevated border border-border">
                <div className="flex items-center gap-2 text-xs font-semibold text-text-primary mb-2">
                  <Target className="w-4 h-4 text-accent" />
                  <span>Daily focus goal (minutes)</span>
                </div>
                <input
                  type="number"
                  min={10}
                  max={480}
                  value={focusTargetMin}
                  onChange={(e) => setFocusTargetMin(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-surface border border-border text-sm text-text-primary focus:outline-none focus:border-accent"
                />
                <p className="text-[11px] text-text-muted mt-1.5">e.g. 50–90 minutes of deep work</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-elevated border border-border space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-accent" />
                  <div>
                    <p className="text-sm font-medium text-text-primary">Reminder Notifications</p>
                    <p className="text-xs text-text-secondary">
                      Uses browser notifications (when open) plus in-app alerts.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={notificationsEnabled ? 'primary' : 'secondary'}
                  onClick={handleEnableNotifications}
                >
                  {notificationsEnabled ? 'Enabled' : 'Enable'}
                </Button>
              </div>

              {notificationsEnabled ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs text-text-primary">
                      <input
                        type="checkbox"
                        checked={morningEnabled}
                        onChange={(e) => setMorningEnabled(e.target.checked)}
                        className="accent-[#22C55E]"
                      />
                      Morning check-in
                    </label>
                    <input
                      type="time"
                      value={morningTime}
                      onChange={(e) => setMorningTime(e.target.value)}
                      className="h-8 px-2 rounded bg-surface border border-border text-xs text-text-primary"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs text-text-primary">
                      <input
                        type="checkbox"
                        checked={eveningEnabled}
                        onChange={(e) => setEveningEnabled(e.target.checked)}
                        className="accent-[#22C55E]"
                      />
                      Evening review
                    </label>
                    <input
                      type="time"
                      value={eveningTime}
                      onChange={(e) => setEveningTime(e.target.value)}
                      className="h-8 px-2 rounded bg-surface border border-border text-xs text-text-primary"
                    />
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button variant="secondary" onClick={() => setStep(2)}>
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </Button>
              <Button size="lg" loading={submitting} onClick={handleFinish}>
                <span>Launch Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  )
}
