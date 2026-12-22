import React from 'react'
import {
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  PauseCircle,
  PlayCircle,
  Bell,
} from 'lucide-react'
import { Checkbox } from '../ui/Checkbox'

export function HabitCard({
  habit,
  category,
  completed = false,
  disabledToggle = false,
  onToggle,
  onEdit,
  onArchive,
  onToggleActive,
  onMoveUp,
  onMoveDown,
  isFirst = false,
  isLast = false,
  showControls = true,
}) {
  const targetLabel =
    habit.target_value != null && habit.target_unit
      ? `${habit.target_value} ${habit.target_unit}`
      : habit.target_value != null
      ? `${habit.target_value}`
      : null

  return (
    <div
      onClick={() => {
        if (!disabledToggle && onToggle) onToggle(habit)
      }}
      className={`group flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-all duration-150 ${
        disabledToggle ? 'cursor-default' : 'cursor-pointer'
      } ${
        completed
          ? 'bg-accent/[0.06] border-accent/25'
          : 'bg-surface border-border hover:border-border-strong'
      } ${!habit.is_active ? 'opacity-65' : ''}`}
    >
      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
        <Checkbox
          checked={completed}
          disabled={disabledToggle}
          onChange={() => onToggle && onToggle(habit)}
          ariaLabel={`Mark ${habit.title} as ${completed ? 'incomplete' : 'complete'}`}
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-sm font-medium transition-colors ${
                completed ? 'text-text-secondary line-through' : 'text-text-primary'
              }`}
            >
              {habit.title}
            </span>

            {targetLabel ? (
              <span className="px-2 py-0.5 rounded-md bg-elevated border border-border text-[11px] text-text-secondary tabular-nums">
                {targetLabel}
              </span>
            ) : null}

            {category ? (
              <span
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium"
                style={{
                  backgroundColor: `${category.color}18`,
                  color: category.color,
                }}
              >
                {category.name}
              </span>
            ) : null}

            {habit.reminder_enabled && habit.reminder_time ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-text-muted">
                <Bell className="w-3 h-3" />
                {habit.reminder_time}
              </span>
            ) : null}

            {!habit.is_active ? (
              <span className="px-1.5 py-0.5 rounded bg-subtle text-[10px] text-text-muted uppercase tracking-wider">
                Paused
              </span>
            ) : null}
          </div>

          {habit.description ? (
            <p className="text-xs text-text-muted mt-0.5 line-clamp-1">{habit.description}</p>
          ) : null}
        </div>
      </div>

      {showControls ? (
        <div
          className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {onMoveUp ? (
            <button
              type="button"
              disabled={isFirst}
              onClick={onMoveUp}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated disabled:opacity-30"
              title="Move up"
              aria-label="Move habit up"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          ) : null}
          {onMoveDown ? (
            <button
              type="button"
              disabled={isLast}
              onClick={onMoveDown}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated disabled:opacity-30"
              title="Move down"
              aria-label="Move habit down"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          ) : null}
          {onToggleActive ? (
            <button
              type="button"
              onClick={() => onToggleActive(habit)}
              className="p-1.5 rounded-lg text-text-muted hover:text-amber-400 hover:bg-elevated"
              title={habit.is_active ? 'Pause habit' : 'Resume habit'}
              aria-label={habit.is_active ? 'Pause habit' : 'Resume habit'}
            >
              {habit.is_active ? (
                <PauseCircle className="w-3.5 h-3.5" />
              ) : (
                <PlayCircle className="w-3.5 h-3.5" />
              )}
            </button>
          ) : null}
          {onEdit ? (
            <button
              type="button"
              onClick={() => onEdit(habit)}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated"
              title="Edit habit"
              aria-label="Edit habit"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          ) : null}
          {onArchive ? (
            <button
              type="button"
              onClick={() => onArchive(habit)}
              className="p-1.5 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/10"
              title="Delete (archive) habit"
              aria-label="Delete habit"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
