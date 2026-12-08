import { useId, useState } from 'react'
import { cn } from '@/lib/cn'

/** Tone for a 0–100 score. Thresholds are deliberately not symmetrical. */
export function scoreTone(v: number): 'good' | 'warn' | 'bad' {
  return v >= 70 ? 'good' : v >= 50 ? 'warn' : 'bad'
}
const toneBar = { good: 'bg-good', warn: 'bg-warn', bad: 'bg-bad' }
const toneText = { good: 'text-good', warn: 'text-warn', bad: 'text-bad' }

/** Number out of 100 in mono, optionally colored by threshold. */
export function Score({ value, of = 100, size = 'md', colored = true, className }: {
  value: number; of?: number; size?: 'sm' | 'md' | 'lg' | 'xl'; colored?: boolean; className?: string
}) {
  const sz = { sm: 'text-sm', md: 'text-lg', lg: 'text-[28px]', xl: 'text-[44px]' }[size]
  return (
    <span className={cn('font-mono tabular leading-none', className)}>
      <span className={cn(sz, colored ? toneText[scoreTone((value / of) * 100)] : 'text-ink')}>{value}</span>
      <span className="text-ink-3 text-[0.55em] ml-0.5">/{of}</span>
    </span>
  )
}

/** Horizontal meter. `target` draws a thin tick (e.g. role benchmark). */
export function Meter({ value, max = 100, target, tone, height = 6, className, label }: {
  value: number; max?: number; target?: number; tone?: 'good' | 'warn' | 'bad' | 'ink' | 'signal'; height?: number; className?: string; label?: string
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  const t = tone ?? scoreTone(pct)
  const fill = t === 'ink' ? 'bg-ink' : t === 'signal' ? 'bg-signal' : toneBar[t]
  return (
    <div className={cn('relative w-full bg-paper-2 rounded-full', className)} style={{ height }}
      role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
      <div className={cn('h-full rounded-full', fill)} style={{ width: `${pct}%` }} />
      {target !== undefined && (
        <div className="absolute -top-1 -bottom-1 w-px bg-ink" style={{ left: `${(target / max) * 100}%` }} title={`Target ${target}`} />
      )}
    </div>
  )
}

/** Tiny trend line, no axes. */
export function Sparkline({ data, width = 96, height = 28, className, stroke = 'var(--color-ink)' }: {
  data: number[]; width?: number; height?: number; className?: string; stroke?: string
}) {
  if (data.length < 2) return null
  const min = Math.min(...data), max = Math.max(...data)
  const span = max - min || 1
  const pts = data.map((d, i) => [(i / (data.length - 1)) * (width - 4) + 2, height - 3 - ((d - min) / span) * (height - 6)])
  const last = pts[pts.length - 1]
  return (
    <svg width={width} height={height} className={className} aria-hidden>
      <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={stroke} />
    </svg>
  )
}

export interface Series { name: string; color: string; values: (number | null)[]; dashed?: boolean }

/**
 * Line chart with y gridlines, x labels and hover readout.
 * Responsive: width follows the container via viewBox.
 */
export function LineChart({ labels, series, height = 220, min = 0, max = 100, yTicks = [0, 25, 50, 75, 100], className, valueSuffix = '' }: {
  labels: string[]; series: Series[]; height?: number; min?: number; max?: number; yTicks?: number[]; className?: string; valueSuffix?: string
}) {
  const W = 640, H = height, padL = 32, padR = 12, padT = 12, padB = 26
  const iw = W - padL - padR, ih = H - padT - padB
  const x = (i: number) => padL + (labels.length === 1 ? iw / 2 : (i / (labels.length - 1)) * iw)
  const y = (v: number) => padT + ih - ((v - min) / (max - min)) * ih
  const [hover, setHover] = useState<number | null>(null)
  const id = useId()

  return (
    <div className={cn('relative', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block" role="img" aria-labelledby={id}
        onMouseLeave={() => setHover(null)}
        onMouseMove={e => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
          const px = ((e.clientX - r.left) / r.width) * W
          const i = Math.round(((px - padL) / iw) * (labels.length - 1))
          setHover(i >= 0 && i < labels.length ? i : null)
        }}>
        <title id={id}>{series.map(s => s.name).join(', ')}</title>
        {yTicks.map(t => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="var(--color-line)" strokeDasharray={t === min ? undefined : '2 3'} />
            <text x={padL - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill="var(--color-ink-3)" fontFamily="var(--font-mono)">{t}</text>
          </g>
        ))}
        {labels.map((l, i) => (
          (labels.length <= 12 || i % Math.ceil(labels.length / 8) === 0 || i === labels.length - 1) && (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--color-ink-3)" fontFamily="var(--font-mono)">{l}</text>
          )
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + ih} stroke="var(--color-ink-4)" />}
        {series.map(s => {
          const segs: string[] = []
          let cur = ''
          s.values.forEach((v, i) => {
            if (v === null) { if (cur) segs.push(cur); cur = ''; return }
            cur += `${cur ? 'L' : 'M'}${x(i)},${y(v)}`
          })
          if (cur) segs.push(cur)
          return (
            <g key={s.name}>
              {segs.map((d, k) => <path key={k} d={d} fill="none" stroke={s.color} strokeWidth="1.75" strokeDasharray={s.dashed ? '4 3' : undefined} strokeLinejoin="round" />)}
              {s.values.map((v, i) => v !== null && (
                <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 3.5 : 2.25} fill="var(--color-surface)" stroke={s.color} strokeWidth="1.5" />
              ))}
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-2 bg-ink text-paper text-[12px] rounded-xs px-2 py-1.5 font-mono"
          style={{ left: `${(x(hover) / W) * 100}%`, transform: hover > labels.length / 2 ? 'translateX(calc(-100% - 8px))' : 'translateX(8px)' }}>
          <div className="text-ink-4 mb-0.5">{labels[hover]}</div>
          {series.map(s => s.values[hover] !== null && (
            <div key={s.name} className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="size-2 rounded-full" style={{ background: s.color }} />{s.name} <span className="ml-auto pl-2">{s.values[hover]}{valueSuffix}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function Legend({ items, className }: { items: { name: string; color: string; dashed?: boolean }[]; className?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink-2', className)}>
      {items.map(i => (
        <span key={i.name} className="inline-flex items-center gap-1.5">
          <svg width="14" height="6" aria-hidden><line x1="0" x2="14" y1="3" y2="3" stroke={i.color} strokeWidth="2" strokeDasharray={i.dashed ? '3 2' : undefined} /></svg>
          {i.name}
        </span>
      ))}
    </div>
  )
}

/** Vertical bars, e.g. sessions per week or cost per day. */
export function BarChart({ labels, values, height = 160, color = 'var(--color-ink)', highlightLast = false, className, format = (v: number) => String(v) }: {
  labels: string[]; values: number[]; height?: number; color?: string; highlightLast?: boolean; className?: string; format?: (v: number) => string
}) {
  const max = Math.max(...values, 1)
  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-end gap-[3px]" style={{ height }}>
        {values.map((v, i) => (
          <div key={i} className="group relative flex-1 h-full flex items-end">
            <div className="w-full rounded-t-[2px] transition-opacity group-hover:opacity-80"
              style={{ height: `${(v / max) * 100}%`, background: highlightLast && i === values.length - 1 ? 'var(--color-signal)' : color, minHeight: v > 0 ? 2 : 0 }} />
            <div className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 hidden group-hover:block bg-ink text-paper font-mono text-[11px] px-1.5 py-0.5 rounded-xs whitespace-nowrap z-10">
              {labels[i]} · {format(v)}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-[3px] mt-1.5">
        {labels.map((l, i) => (
          <div key={i} className="flex-1 text-center font-mono text-[10px] text-ink-3 truncate">
            {labels.length <= 14 || i % Math.ceil(labels.length / 7) === 0 ? l : ''}
          </div>
        ))}
      </div>
    </div>
  )
}
