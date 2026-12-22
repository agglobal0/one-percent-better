import React, { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { getWeekdayName } from '../../utils/dateUtils'

const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6]

export function HabitFormModal({ isOpen, onClose, onSave, initialHabit = null, categories = [] }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [frequencyType, setFrequencyType] = useState('daily')
  const [weekdays, setWeekdays] = useState(ALL_WEEKDAYS)
  const [targetValue, setTargetValue] = useState('')
  const [targetUnit, setTargetUnit] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [reminderEnabled, setReminderEnabled] = useState(false)
  const [reminderTime, setReminderTime] = useState('09:00')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setError('')
    if (initialHabit) {
      setTitle(initialHabit.title || '')
      setDescription(initialHabit.description || '')
      setCategoryId(initialHabit.category_id || '')
      setFrequencyType(initialHabit.frequency_type || 'daily')
      setWeekdays(
        Array.isArray(initialHabit.weekdays) && initialHabit.weekdays.length > 0
          ? initialHabit.weekdays
          : ALL_WEEKDAYS
      )
      setTargetValue(initialHabit.target_value ?? '')
      setTargetUnit(initialHabit.target_unit || '')
      setIsActive(initialHabit.is_active ?? true)
      setReminderEnabled(Boolean(initialHabit.reminder_enabled))
      setReminderTime(initialHabit.reminder_time || '09:00')
    } else {
      setTitle('')
      setDescription('')
      setCategoryId(categories[0]?.id || '')
      setFrequencyType('daily')
      setWeekdays(ALL_WEEKDAYS)
      setTargetValue('')
      setTargetUnit('')
      setIsActive(true)
      setReminderEnabled(false)
      setReminderTime('09:00')
    }
  }, [isOpen, initialHabit, categories])

  const toggleWeekday = (dayIdx) => {
    setWeekdays((prev) => {
      if (prev.includes(dayIdx)) {
        if (prev.length === 1) return prev // Keep at least 1 day
        return prev.filter((d) => d !== dayIdx)
      }
      return [...prev, dayIdx].sort((a, b) => a - b)
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!title.trim()) {
      setError('Habit title is required.')
      return
    }

    setSaving(true)
    try {
      await onSave({
        title,
        description,
        category_id: categoryId || null,
        frequency_type: frequencyType,
        weekdays: frequencyType === 'daily' ? ALL_WEEKDAYS : weekdays,
        target_value: targetValue === '' ? null : Number(targetValue),
        target_unit: targetUnit,
        is_active: isActive,
        reminder_enabled: reminderEnabled,
        reminder_time: reminderEnabled ? reminderTime : null,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to save habit.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialHabit ? 'Edit Habit' : 'Create New Habit'}
      subtitle="Define a clear, repeatable daily or weekly habit."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/25 text-xs text-red-400">
            {error}
          </div>
        ) : null}

        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Habit title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Read 10 pages"
            className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Description (optional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Why this habit matters or how to execute it..."
            className="w-full px-3 py-2 rounded-lg bg-elevated border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary focus:outline-none focus:border-accent"
            >
              <option value="">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Frequency
            </label>
            <select
              value={frequencyType}
              onChange={(e) => setFrequencyType(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary focus:outline-none focus:border-accent"
            >
              <option value="daily">Every day (Daily)</option>
              <option value="weekly">Specific weekdays (Weekly)</option>
            </select>
          </div>
        </div>

        {frequencyType === 'weekly' ? (
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Scheduled weekdays
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_WEEKDAYS.map((dayIdx) => {
                const selected = weekdays.includes(dayIdx)
                return (
                  <button
                    key={dayIdx}
                    type="button"
                    onClick={() => toggleWeekday(dayIdx)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      selected
                        ? 'bg-accent/15 border-accent/40 text-accent'
                        : 'bg-elevated border-border text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    {getWeekdayName(dayIdx, true)}
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Target quantity/duration
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder="e.g. 10"
              className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Unit
            </label>
            <input
              type="text"
              value={targetUnit}
              onChange={(e) => setTargetUnit(e.target.value)}
              placeholder="pages, min, steps..."
              className="w-full h-9 px-3 rounded-lg bg-elevated border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-elevated border border-border space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-primary">Habit active</p>
              <p className="text-[11px] text-text-muted">Disable anytime without losing history</p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-[#22C55E]"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <div>
              <p className="text-xs font-medium text-text-primary">Habit reminder</p>
              <p className="text-[11px] text-text-muted">Notify at preferred time</p>
            </div>
            <div className="flex items-center gap-2">
              {reminderEnabled ? (
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="h-8 px-2 rounded-md bg-surface border border-border text-xs text-text-primary"
                />
              ) : null}
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#22C55E]"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {initialHabit ? 'Save changes' : 'Create habit'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
