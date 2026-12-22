import React from 'react'
import { Check } from 'lucide-react'

export function Checkbox({
  checked = false,
  onChange,
  disabled = false,
  ariaLabel = 'Toggle checkbox',
  size = 'md',
}) {
  const sizeClass = size === 'sm' ? 'w-4 h-4 rounded-md' : 'w-5 h-5 rounded-md'
  const iconClass = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        if (!disabled && onChange) onChange(!checked)
      }}
      className={`${sizeClass} inline-flex items-center justify-center shrink-0 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
        checked
          ? 'bg-accent border border-accent text-neutral-950 scale-100'
          : 'bg-elevated border border-border-strong hover:border-accent/60 text-transparent'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-90'}`}
    >
      <Check className={`${iconClass} stroke-[2.75] transition-transform duration-150 ${checked ? 'scale-100' : 'scale-0'}`} />
    </button>
  )
}
