import React, { useState } from 'react'
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { CategoryIcon } from '../ui/CategoryIcon'
import { CATEGORY_COLORS } from '../../utils/constants'

const ICON_OPTIONS = ['Layers', 'Dumbbell', 'BookOpen', 'Code2', 'Brain', 'ShieldCheck', 'Heart', 'Target', 'Flame', 'Sparkles']

export function CategoryManagerModal({
  isOpen,
  onClose,
  categories = [],
  onAdd,
  onUpdate,
  onDelete,
}) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(CATEGORY_COLORS[0])
  const [icon, setIcon] = useState('Layers')
  const [saving, setSaving] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('#22C55E')
  const [editIcon, setEditIcon] = useState('Layers')

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      await onAdd({ name, color, icon })
      setName('')
    } finally {
      setSaving(false)
    }
  }

  const startEdit = (cat) => {
    setEditingId(cat.id)
    setEditName(cat.name)
    setEditColor(cat.color)
    setEditIcon(cat.icon || 'Layers')
  }

  const saveEdit = async (cat) => {
    if (!editName.trim()) return
    await onUpdate(cat.id, {
      name: editName,
      color: editColor,
      icon: editIcon,
      sort_order: cat.sort_order,
    })
    setEditingId(null)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Manage Categories"
      subtitle="Add, rename, or customize colors and icons for your habit pillars."
    >
      <div className="space-y-5">
        <form onSubmit={handleAdd} className="p-3.5 rounded-xl bg-elevated border border-border space-y-3">
          <p className="text-xs font-semibold text-text-primary">New Category</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Category name..."
              className="flex-1 h-9 px-3 rounded-lg bg-surface border border-border text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
            <select
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="h-9 px-2.5 rounded-lg bg-surface border border-border text-xs text-text-primary"
            >
              {ICON_OPTIONS.map((ic) => (
                <option key={ic} value={ic}>
                  {ic}
                </option>
              ))}
            </select>
            <Button type="submit" size="sm" loading={saving} className="h-9">
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </Button>
          </div>
          <div className="flex items-center gap-1.5">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`w-5 h-5 rounded-full transition-transform ${
                  color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-elevated scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Select color ${c}`}
              />
            ))}
          </div>
        </form>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-elevated/60 border border-border"
            >
              {editingId === cat.id ? (
                <div className="flex-1 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 min-w-[140px] h-8 px-2.5 rounded-lg bg-surface border border-border text-xs text-text-primary"
                  />
                  <select
                    value={editIcon}
                    onChange={(e) => setEditIcon(e.target.value)}
                    className="h-8 px-2 rounded-lg bg-surface border border-border text-xs text-text-primary"
                  >
                    {ICON_OPTIONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                  <input
                    type="color"
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    className="w-8 h-8 rounded bg-surface border border-border p-0.5 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => saveEdit(cat)}
                    className="p-1.5 rounded-lg bg-accent/15 text-accent hover:bg-accent/25"
                    aria-label="Save category"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-subtle"
                    aria-label="Cancel edit"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-sm font-medium text-text-primary truncate">{cat.name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-subtle transition-colors"
                      aria-label={`Edit ${cat.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(cat.id)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}
