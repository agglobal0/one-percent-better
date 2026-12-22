import React from 'react'

export function ProgressBar({
  value = 0,
  height = 'h-2',
  colorClass = 'bg-accent',
  showLabel = false,
  className = '',
}) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0))
  return (
    <div className={`w-full ${className}`}>
      <div className={`w-full ${height} rounded-full bg-subtle overflow-hidden`}>
        <div
          className={`h-full rounded-full ${colorClass} transition-all duration-300 ease-out`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel ? (
        <div className="flex justify-end mt-1">
          <span className="text-xs text-text-secondary tabular-nums">{clamped}%</span>
        </div>
      ) : null}
    </div>
  )
}
