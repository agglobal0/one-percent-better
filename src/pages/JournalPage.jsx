import React, { useEffect, useMemo, useState } from 'react'
import { BookOpen, Search, Save, Trash2, Calendar } from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { Card, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { JOURNAL_QUESTIONS } from '../utils/constants'
import { formatDisplayDate, getTodayKey } from '../utils/dateUtils'

export function JournalPage() {
  const { journalEntries, settings, saveJournal, removeJournal } = useAppData()
  const todayKey = getTodayKey()

  const [selectedDate, setSelectedDate] = useState(todayKey)
  const [searchQuery, setSearchQuery] = useState('')
  const [answers, setAnswers] = useState({
    biggest_achievement: '',
    learned_today: '',
    improve_tomorrow: '',
    grateful_for: '',
    biggest_challenge: '',
    freeform_notes: '',
    mood_rating: 4,
  })
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const currentEntry = useMemo(
    () => journalEntries.find((e) => e.entry_date === selectedDate) || null,
    [journalEntries, selectedDate]
  )

  useEffect(() => {
    if (currentEntry) {
      setAnswers({
        biggest_achievement: currentEntry.biggest_achievement || '',
        learned_today: currentEntry.learned_today || '',
        improve_tomorrow: currentEntry.improve_tomorrow || '',
        grateful_for: currentEntry.grateful_for || '',
        biggest_challenge: currentEntry.biggest_challenge || '',
        freeform_notes: currentEntry.freeform_notes || '',
        mood_rating: currentEntry.mood_rating || 4,
      })
    } else {
      setAnswers({
        biggest_achievement: '',
        learned_today: '',
        improve_tomorrow: '',
        grateful_for: '',
        biggest_challenge: '',
        freeform_notes: '',
        mood_rating: 4,
      })
    }
  }, [currentEntry, selectedDate])

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return journalEntries
    return journalEntries.filter((e) =>
      [
        e.entry_date,
        e.biggest_achievement,
        e.learned_today,
        e.improve_tomorrow,
        e.grateful_for,
        e.biggest_challenge,
        e.freeform_notes,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [journalEntries, searchQuery])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await saveJournal({
        entry_date: selectedDate,
        ...answers,
      })
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await removeJournal(deleteTarget.id)
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Daily Journal</h1>
          <p className="text-xs text-text-secondary mt-1">
            Private daily reflection kept strictly encrypted and isolated via Row Level Security.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-text-muted" />
          <input
            type="date"
            value={selectedDate}
            max={todayKey}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="h-9 px-3 rounded-lg bg-surface border border-border text-sm text-text-primary focus:outline-none focus:border-accent"
          />
          {selectedDate !== todayKey ? (
            <Button size="sm" variant="secondary" onClick={() => setSelectedDate(todayKey)}>
              Today
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Reflection Form */}
        <Card className="lg:col-span-2 p-5 sm:p-6">
          <CardHeader
            title={`Reflection — ${formatDisplayDate(selectedDate, settings?.date_format)}`}
            subtitle={currentEntry ? 'Saved entry (editing updates this date)' : 'New daily reflection'}
            action={
              currentEntry ? (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setDeleteTarget(currentEntry)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </Button>
              ) : null
            }
          />

          <form onSubmit={handleSave} className="space-y-4">
            {JOURNAL_QUESTIONS.map((q, idx) => (
              <div key={q.key}>
                <label className="block text-xs font-semibold text-text-primary mb-1.5">
                  {idx + 1}. {q.question}
                </label>
                <textarea
                  rows={2}
                  value={answers[q.key]}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))
                  }
                  placeholder={q.placeholder}
                  className="w-full px-3 py-2 rounded-lg bg-elevated border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent resize-y"
                />
              </div>
            ))}

            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1.5">
                Additional Notes (optional)
              </label>
              <textarea
                rows={3}
                value={answers.freeform_notes}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, freeform_notes: e.target.value }))
                }
                placeholder="Any extra thoughts, ideas, or lessons from today..."
                className="w-full px-3 py-2 rounded-lg bg-elevated border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent resize-y"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-border">
              <div className="flex items-center gap-2">
                <span className="text-xs text-text-secondary">Day Rating:</span>
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, mood_rating: rating }))}
                    className={`w-7 h-7 rounded-lg text-xs font-semibold border transition-colors ${
                      answers.mood_rating === rating
                        ? 'bg-accent/20 border-accent text-accent'
                        : 'bg-elevated border-border text-text-muted hover:text-text-primary'
                    }`}
                  >
                    {rating}
                  </button>
                ))}
              </div>

              <Button type="submit" loading={saving}>
                <Save className="w-4 h-4" />
                <span>{currentEntry ? 'Update Reflection' : 'Save Reflection'}</span>
              </Button>
            </div>
          </form>
        </Card>

        {/* Browse & Search Previous Entries */}
        <Card className="p-5 flex flex-col gap-4 h-fit">
          <CardHeader
            title="Past Reflections"
            subtitle={`${journalEntries.length} total entr${journalEntries.length === 1 ? 'y' : 'ies'}`}
            className="mb-0"
          />

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search journal entries..."
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-elevated border border-border text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>

          {filteredEntries.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <BookOpen className="w-6 h-6 text-text-muted mx-auto" />
              <p className="text-xs text-text-secondary">
                {journalEntries.length === 0
                  ? 'No journal entries yet. Write your first reflection today.'
                  : 'No entries match your search.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {filteredEntries.map((entry) => {
                const active = entry.entry_date === selectedDate
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedDate(entry.entry_date)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-accent/10 border-accent/35'
                        : 'bg-elevated/60 border-border hover:border-border-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-text-primary">
                        {formatDisplayDate(entry.entry_date, settings?.date_format)}
                      </span>
                      {entry.mood_rating ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface border border-border text-text-secondary">
                          {entry.mood_rating}/5
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-text-secondary line-clamp-2">
                      {entry.biggest_achievement ||
                        entry.learned_today ||
                        entry.grateful_for ||
                        entry.freeform_notes ||
                        'Saved reflection'}
                    </p>
                  </button>
                )
              })}
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete journal entry?"
        description={`Your reflection for ${deleteTarget?.entry_date} will be permanently deleted.`}
        confirmLabel="Delete Entry"
        loading={deleting}
      />
    </div>
  )
}
