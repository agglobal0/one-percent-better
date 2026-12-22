import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Play, Pause, RotateCcw, CheckCircle2, Timer as TimerIcon, Clock } from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../context/ToastContext'
import { Card, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ProgressBar } from '../components/ui/ProgressBar'
import { FOCUS_PRESETS } from '../utils/constants'
import { getTodayKey } from '../utils/dateUtils'
import { sendBrowserOrInAppNotification } from '../hooks/useReminders'

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(528, ctx.currentTime)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.7)
  } catch {
    // Audio optional
  }
}

export function FocusTimerPage() {
  const { focusSessions, settings, logFocusSession } = useAppData()
  const toast = useToast()
  const todayKey = getTodayKey()

  const [selectedPresetId, setSelectedPresetId] = useState('focus-25')
  const [customMinutes, setCustomMinutes] = useState(35)
  const [customType, setCustomType] = useState('focus')
  const [sessionLabel, setSessionLabel] = useState('')

  const activeConfig = useMemo(() => {
    if (selectedPresetId === 'custom') {
      const mins = Math.min(180, Math.max(1, Number(customMinutes) || 25))
      return {
        label: `${mins}m Custom`,
        minutes: mins,
        type: customType,
      }
    }
    return FOCUS_PRESETS.find((p) => p.id === selectedPresetId) || FOCUS_PRESETS[0]
  }, [selectedPresetId, customMinutes, customType])

  const totalSeconds = activeConfig.minutes * 60
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds)
  const [isRunning, setIsRunning] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const completedRef = useRef(false)

  // Reset timer when preset changes while not running
  useEffect(() => {
    if (!isRunning && !hasStarted) {
      setSecondsLeft(activeConfig.minutes * 60)
      completedRef.current = false
    }
  }, [activeConfig.minutes, isRunning, hasStarted])

  useEffect(() => {
    if (!isRunning) return
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [isRunning])

  // Handle natural completion when secondsLeft reaches 0
  useEffect(() => {
    if (secondsLeft === 0 && hasStarted && !completedRef.current) {
      completedRef.current = true
      setIsRunning(false)
      setHasStarted(false)
      playChime()
      sendBrowserOrInAppNotification(
        `${activeConfig.label} Complete!`,
        activeConfig.type === 'focus'
          ? 'Great deep work session. Take a short break.'
          : 'Break finished. Ready for the next focus block?',
        toast
      )
      logFocusSession({
        session_date: getTodayKey(),
        session_type: activeConfig.type,
        preset_name: activeConfig.label,
        planned_minutes: activeConfig.minutes,
        actual_minutes: activeConfig.minutes,
        label: sessionLabel,
      }).catch((err) => toast.error('Could not save session', err.message))
    }
  }, [secondsLeft, hasStarted, activeConfig, sessionLabel, logFocusSession, toast])

  const selectPreset = (presetId) => {
    setIsRunning(false)
    setHasStarted(false)
    completedRef.current = false
    setSelectedPresetId(presetId)
    if (presetId !== 'custom') {
      const p = FOCUS_PRESETS.find((x) => x.id === presetId)
      if (p) setSecondsLeft(p.minutes * 60)
    } else {
      const mins = Math.min(180, Math.max(1, Number(customMinutes) || 25))
      setSecondsLeft(mins * 60)
    }
  }

  const handleStartOrResume = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(totalSeconds)
    }
    completedRef.current = false
    setHasStarted(true)
    setIsRunning(true)
  }

  const handlePause = () => {
    setIsRunning(false)
  }

  const handleReset = () => {
    setIsRunning(false)
    setHasStarted(false)
    completedRef.current = false
    setSecondsLeft(totalSeconds)
  }

  const handleFinishEarly = async () => {
    const elapsedMinutes = Math.max(1, Math.round((totalSeconds - secondsLeft) / 60))
    setIsRunning(false)
    setHasStarted(false)
    completedRef.current = true
    setSecondsLeft(totalSeconds)
    await logFocusSession({
      session_date: getTodayKey(),
      session_type: activeConfig.type,
      preset_name: activeConfig.label,
      planned_minutes: activeConfig.minutes,
      actual_minutes: elapsedMinutes,
      label: sessionLabel,
    })
  }

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0')
  const progressPct = totalSeconds > 0 ? Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100) : 0

  // SVG Ring geometry
  const radius = 104
  const circumference = 2 * Math.PI * radius
  const strokeOffset = circumference - (progressPct / 100) * circumference

  // Daily Focus Stats
  const todaySessions = useMemo(
    () => focusSessions.filter((s) => s.session_date === todayKey),
    [focusSessions, todayKey]
  )
  const todayFocusMinutes = useMemo(
    () =>
      todaySessions
        .filter((s) => s.session_type === 'focus')
        .reduce((acc, s) => acc + (s.actual_minutes || 0), 0),
    [todaySessions]
  )
  const dailyTarget = settings?.daily_focus_target_minutes || 60
  const focusGoalPct = Math.min(100, Math.round((todayFocusMinutes / dailyTarget) * 100))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">Focus Timer</h1>
        <p className="text-xs text-text-secondary mt-1">
          Protect deep work blocks. Every completed session is recorded to your Supabase stats.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timer Card */}
        <Card className="lg:col-span-2 p-6 sm:p-8 flex flex-col items-center justify-center space-y-6">
          {/* Presets */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {FOCUS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  selectedPresetId === preset.id
                    ? 'bg-accent/15 border-accent/40 text-accent'
                    : 'bg-elevated border-border text-text-secondary hover:text-text-primary'
                }`}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => selectPreset('custom')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                selectedPresetId === 'custom'
                  ? 'bg-accent/15 border-accent/40 text-accent'
                  : 'bg-elevated border-border text-text-secondary hover:text-text-primary'
              }`}
            >
              Custom
            </button>
          </div>

          {selectedPresetId === 'custom' ? (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-elevated border border-border">
              <label className="text-xs text-text-secondary">Minutes:</label>
              <input
                type="number"
                min={1}
                max={180}
                value={customMinutes}
                disabled={isRunning}
                onChange={(e) => {
                  const val = e.target.value
                  setCustomMinutes(val)
                  if (!isRunning && !hasStarted) {
                    setSecondsLeft(Math.min(180, Math.max(1, Number(val) || 1)) * 60)
                  }
                }}
                className="w-20 h-8 px-2.5 rounded-lg bg-surface border border-border text-xs text-text-primary"
              />
              <select
                value={customType}
                disabled={isRunning}
                onChange={(e) => setCustomType(e.target.value)}
                className="h-8 px-2.5 rounded-lg bg-surface border border-border text-xs text-text-primary"
              >
                <option value="focus">Focus</option>
                <option value="break">Break</option>
              </select>
            </div>
          ) : null}

          {/* Circular Timer Display */}
          <div className="relative w-60 h-60 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="var(--bg-elevated)"
                strokeWidth="10"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke={activeConfig.type === 'focus' ? '#22C55E' : '#38BDF8'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] uppercase tracking-widest text-text-muted font-medium">
                {activeConfig.type === 'focus' ? 'Focus Session' : 'Recovery Break'}
              </span>
              <span className="text-5xl font-bold font-mono tracking-tight text-text-primary tabular-nums mt-1">
                {minsDisplay}:{secsDisplay}
              </span>
              <span className="text-xs text-text-secondary mt-1.5">{activeConfig.label}</span>
            </div>
          </div>

          {/* Optional Task Label */}
          <input
            type="text"
            value={sessionLabel}
            onChange={(e) => setSessionLabel(e.target.value)}
            placeholder="What are you focusing on? (optional)"
            className="w-full max-w-sm h-9 px-3 rounded-lg bg-elevated border border-border text-xs text-text-primary placeholder:text-text-muted text-center focus:outline-none focus:border-accent"
          />

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!isRunning ? (
              <Button size="lg" onClick={handleStartOrResume}>
                <Play className="w-4 h-4" />
                <span>{hasStarted ? 'Resume' : 'Start Focus'}</span>
              </Button>
            ) : (
              <Button size="lg" variant="secondary" onClick={handlePause}>
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </Button>
            )}

            <Button size="lg" variant="secondary" onClick={handleReset}>
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </Button>

            {hasStarted && totalSeconds - secondsLeft >= 60 ? (
              <Button size="lg" variant="ghost" onClick={handleFinishEarly}>
                <CheckCircle2 className="w-4 h-4 text-accent" />
                <span>Log Elapsed</span>
              </Button>
            ) : null}
          </div>
        </Card>

        {/* Daily Focus Stats & Session History */}
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Today’s Focus Stats"
              subtitle={`Daily target: ${dailyTarget} min`}
              action={<Clock className="w-4 h-4 text-accent" />}
            />
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="p-3 rounded-xl bg-elevated border border-border">
                <p className="text-[11px] text-text-muted">Focus Minutes</p>
                <p className="text-xl font-bold text-text-primary tabular-nums mt-0.5">
                  {todayFocusMinutes}m
                </p>
              </div>
              <div className="p-3 rounded-xl bg-elevated border border-border">
                <p className="text-[11px] text-text-muted">Sessions Today</p>
                <p className="text-xl font-bold text-text-primary tabular-nums mt-0.5">
                  {todaySessions.filter((s) => s.session_type === 'focus').length}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-text-secondary">Daily focus goal</span>
              <span className="font-medium text-text-primary tabular-nums">{focusGoalPct}%</span>
            </div>
            <ProgressBar value={focusGoalPct} />
          </Card>

          <Card>
            <CardHeader
              title="Recent Sessions"
              subtitle={`${focusSessions.length} total recorded`}
            />
            {focusSessions.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <TimerIcon className="w-6 h-6 text-text-muted mx-auto" />
                <p className="text-xs text-text-secondary">
                  Complete a timer block to record your first session.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {focusSessions.slice(0, 15).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-elevated/60 border border-border text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary truncate">
                        {s.label || s.preset_name}
                      </p>
                      <p className="text-[11px] text-text-muted">
                        {s.session_date} · {s.session_type}
                      </p>
                    </div>
                    <span className="font-semibold text-accent tabular-nums shrink-0">
                      {s.actual_minutes}m
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
