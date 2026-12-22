import React, { useState } from 'react'
import { formatDisplayDate } from '../../utils/dateUtils'

/**
 * Clean, responsive SVG area/line chart with interactive hover tooltip.
 */
export function TrendLineChart({ data = [], height = 190, emptyMessage = 'No data in selected range.' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  if (!data.length) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-text-muted">
        {emptyMessage}
      </div>
    )
  }

  const width = 640
  const padLeft = 34
  const padRight = 14
  const padTop = 14
  const padBottom = 26
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW / 2

  const points = data.map((d, i) => {
    const x = data.length > 1 ? padLeft + i * stepX : padLeft + innerW / 2
    const y = padTop + innerH - (Math.min(100, Math.max(0, d.percentage)) / 100) * innerH
    return { x, y, ...d }
  })

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : ''

  const activePoint = hoveredIdx != null ? points[hoveredIdx] : null
  const labelIndices = data.length <= 7
    ? data.map((_, i) => i)
    : [0, Math.floor((data.length - 1) / 2), data.length - 1]

  return (
    <div className="relative w-full">
      {activePoint ? (
        <div className="mb-2 flex items-center justify-between text-xs px-2 py-1 rounded-md bg-elevated border border-border">
          <span className="text-text-secondary">
            {activePoint.dateKey ? formatDisplayDate(activePoint.dateKey) : activePoint.label}
          </span>
          <span className="font-semibold text-accent tabular-nums">
            {activePoint.percentage}% ({activePoint.completed}/{activePoint.scheduled})
          </span>
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="greenAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22C55E" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#22C55E" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal Grid Lines */}
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padTop + innerH - (tick / 100) * innerH
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                className="text-border"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-text-muted text-[10px] tabular-nums"
              >
                {tick}%
              </text>
            </g>
          )
        })}

        {areaPath ? <path d={areaPath} fill="url(#greenAreaGrad)" /> : null}
        {points.length > 1 ? (
          <path d={linePath} fill="none" stroke="#22C55E" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
        ) : null}

        {/* X Axis Labels */}
        {labelIndices.map((idx) => {
          const p = points[idx]
          if (!p) return null
          const lbl = p.label || (p.dateKey ? p.dateKey.slice(5) : '')
          return (
            <text
              key={idx}
              x={p.x}
              y={height - 6}
              textAnchor="middle"
              className="fill-text-muted text-[10px] tabular-nums"
            >
              {lbl}
            </text>
          )
        })}

        {/* Hover points */}
        {points.map((p, i) => (
          <g key={i} onMouseEnter={() => setHoveredIdx(i)}>
            <rect
              x={p.x - Math.max(8, stepX / 2)}
              y={padTop}
              width={Math.max(16, stepX)}
              height={innerH}
              fill="transparent"
              className="cursor-pointer"
            />
            {(hoveredIdx === i || data.length <= 14) ? (
              <circle
                cx={p.x}
                cy={p.y}
                r={hoveredIdx === i ? 4.5 : 2.5}
                fill="#22C55E"
                stroke="var(--bg-surface)"
                strokeWidth="1.5"
              />
            ) : null}
          </g>
        ))}
      </svg>
    </div>
  )
}

/**
 * Clean Bar Chart for Weekly / Monthly comparison.
 */
export function BarComparisonChart({ data = [], height = 180 }) {
  const [hoverIdx, setHoverIdx] = useState(null)

  if (!data.length) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-text-muted">
        No performance bars to display yet.
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {hoverIdx != null && data[hoverIdx] ? (
        <div className="flex items-center justify-between text-xs px-2.5 py-1 rounded-md bg-elevated border border-border">
          <span className="text-text-secondary">
            {data[hoverIdx].monthKey || data[hoverIdx].label}
          </span>
          <span className="font-semibold text-accent tabular-nums">
            {data[hoverIdx].percentage}% ({data[hoverIdx].completed}/{data[hoverIdx].scheduled})
          </span>
        </div>
      ) : null}

      <div
        className="flex items-end gap-2 pt-4 pb-1 px-1"
        style={{ height }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {data.map((item, idx) => {
          const pct = Math.min(100, Math.max(0, item.percentage || 0))
          const barHeight = Math.max(4, Math.round((pct / 100) * (height - 44)))
          return (
            <div
              key={idx}
              onMouseEnter={() => setHoverIdx(idx)}
              className="flex-1 flex flex-col items-center justify-end gap-1.5 min-w-0 cursor-pointer group"
            >
              <span className="text-[10px] text-text-muted tabular-nums group-hover:text-text-primary transition-colors">
                {pct}%
              </span>
              <div className="w-full max-w-[36px] rounded-t-md bg-elevated overflow-hidden flex items-end justify-center">
                <div
                  className="w-full rounded-t-md bg-accent/80 group-hover:bg-accent transition-all duration-200"
                  style={{ height: `${barHeight}px` }}
                />
              </div>
              <span className="text-[10px] text-text-muted truncate max-w-full tabular-nums">
                {item.monthKey ? item.monthKey.slice(2) : item.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Calendar Heatmap for daily series.
 */
export function CalendarHeatmap({ dailySeries = [], onSelectDate }) {
  if (!dailySeries.length) {
    return (
      <div className="py-8 text-center text-xs text-text-muted">
        No days in selected range.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {dailySeries.map((day) => {
          let bgClass = 'bg-elevated border-border text-text-muted'
          if (day.scheduled > 0) {
            if (day.percentage === 100) {
              bgClass = 'bg-accent border-accent text-neutral-950'
            } else if (day.percentage >= 50) {
              bgClass = 'bg-accent/45 border-accent/60 text-text-primary'
            } else if (day.percentage > 0) {
              bgClass = 'bg-amber-500/40 border-amber-500/50 text-text-primary'
            } else {
              bgClass = 'bg-subtle border-border-strong text-text-muted'
            }
          }

          return (
            <button
              key={day.dateKey}
              type="button"
              onClick={() => onSelectDate && onSelectDate(day.dateKey)}
              title={`${day.dateKey}: ${day.percentage}% (${day.completed}/${day.scheduled})`}
              className={`w-5 h-5 sm:w-6 sm:h-6 rounded-[5px] border transition-transform hover:scale-110 ${bgClass}`}
              aria-label={`${day.dateKey} ${day.percentage}%`}
            />
          )
        })}
      </div>

      <div className="flex items-center justify-end gap-2 text-[11px] text-text-muted">
        <span>Less</span>
        <span className="w-3 h-3 rounded bg-subtle border border-border-strong" />
        <span className="w-3 h-3 rounded bg-amber-500/40 border border-amber-500/50" />
        <span className="w-3 h-3 rounded bg-accent/45 border border-accent/60" />
        <span className="w-3 h-3 rounded bg-accent border border-accent" />
        <span>100%</span>
      </div>
    </div>
  )
}
