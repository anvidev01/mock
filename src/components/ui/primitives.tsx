import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '@/lib/cn'

/* ---------------------------------------------------------------- Button */

type Variant = 'primary' | 'signal' | 'secondary' | 'ghost' | 'danger' | 'link'
type Size = 'sm' | 'md' | 'lg'

const variantCls: Record<Variant, string> = {
  primary: 'bg-ink text-paper hover:bg-pine hover:border-pine border border-ink',
  signal: 'bg-signal text-white hover:bg-signal-2 border border-signal-2/40',
  secondary: 'bg-surface text-ink border border-line-2 hover:border-ink-3 hover:bg-paper',
  ghost: 'text-ink-2 hover:text-ink hover:bg-paper-2 border border-transparent',
  danger: 'bg-surface text-bad border border-bad/40 hover:bg-bad-soft',
  link: 'text-ink underline underline-offset-4 decoration-line-2 hover:decoration-ink border-0 !px-0 !h-auto',
}
const sizeCls: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  lg: 'h-11 px-5 text-[15px] gap-2',
}

export function buttonClass(variant: Variant = 'secondary', size: Size = 'md', extra?: string) {
  return cn(
    'inline-flex items-center justify-center rounded-sm font-medium whitespace-nowrap transition-colors duration-100 disabled:opacity-50 disabled:pointer-events-none select-none',
    variantCls[variant], sizeCls[size], extra,
  )
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', className, type = 'button', ...rest }, ref,
) {
  return <button ref={ref} type={type} className={buttonClass(variant, size, className)} {...rest} />
})

export function ButtonLink({ variant = 'secondary', size = 'md', className, ...rest }: LinkProps & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />
}

/* ---------------------------------------------------------------- Panel */

export function Panel({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('bg-surface border border-line rounded-md', className)} {...rest} />
}

export function PanelHeader({ title, meta, action, className }: { title: ReactNode; meta?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center justify-between gap-3 px-4 h-12 border-b border-line', className)}>
      <div className="flex items-baseline gap-2 min-w-0">
        <h3 className="text-sm font-semibold truncate">{title}</h3>
        {meta && <span className="text-[13px] text-ink-3 truncate">{meta}</span>}
      </div>
      {action}
    </div>
  )
}

/* ---------------------------------------------------------------- Page header */

export function PageHeader({ title, description, actions, eyebrow, className }: {
  title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode; className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-6 md:mb-8', className)}>
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-1.5">{eyebrow}</div>}
        <h1 className="text-[26px] md:text-[28px] leading-tight font-semibold">{title}</h1>
        {description && <p className="mt-1.5 text-ink-2 max-w-2xl text-[14px]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}

/* ---------------------------------------------------------------- Badge */

type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info' | 'signal' | 'outline'
const toneCls: Record<Tone, string> = {
  neutral: 'bg-paper-2 text-ink-2',
  good: 'bg-good-soft text-good',
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-bad-soft text-bad',
  info: 'bg-info-soft text-info',
  signal: 'bg-signal-soft text-signal-2',
  outline: 'border border-line-2 text-ink-2',
}
export function Badge({ tone = 'neutral', className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cn('inline-flex items-center gap-1 h-5 px-1.5 rounded-xs text-[12px] font-medium whitespace-nowrap', toneCls[tone], className)} {...rest} />
}

/* Evidence status used by Resume Defense, reports and the gap engine. */
export type Evidence = 'demonstrated' | 'partial' | 'insufficient' | 'unassessed'
export const evidenceMeta: Record<Evidence, { label: string; tone: Tone; dot: string }> = {
  demonstrated: { label: 'Demonstrated', tone: 'good', dot: 'bg-good' },
  partial: { label: 'Partly shown', tone: 'warn', dot: 'bg-warn' },
  insufficient: { label: 'Not shown', tone: 'bad', dot: 'bg-bad' },
  unassessed: { label: 'Not yet asked', tone: 'neutral', dot: 'bg-ink-4' },
}
export function EvidenceTag({ status, className }: { status: Evidence; className?: string }) {
  const m = evidenceMeta[status]
  return (
    <Badge tone={m.tone} className={className}>
      <span className={cn('size-1.5 rounded-full', m.dot)} aria-hidden />
      {m.label}
    </Badge>
  )
}

/* ---------------------------------------------------------------- Form controls */

export function Label({ className, ...rest }: HTMLAttributes<HTMLLabelElement> & { htmlFor?: string }) {
  return <label className={cn('block text-[13px] font-medium text-ink mb-1.5', className)} {...rest} />
}
export function Hint({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('mt-1.5 text-[12.5px] text-ink-3', className)} {...rest} />
}
const fieldCls = 'w-full bg-surface border border-line-2 rounded-sm px-3 text-sm text-ink placeholder:text-ink-4 hover:border-ink-4 focus:border-ink focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-ink/10 disabled:bg-paper-2 disabled:text-ink-3'
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cn(fieldCls, 'h-9', className)} {...rest} />
})
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cn(fieldCls, 'py-2 leading-relaxed min-h-24', className)} {...rest} />
})
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={cn(fieldCls, 'h-9 appearance-none pr-8', className)} {...rest}>{children}</select>
      <svg className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-3" width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
    </div>
  )
}

export function Checkbox({ label, description, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; description?: ReactNode }) {
  return (
    <label className={cn('flex items-start gap-2.5 cursor-pointer text-sm', className)}>
      <input type="checkbox" className="mt-0.5 size-4 accent-ink shrink-0" {...rest} />
      <span>
        <span className="text-ink">{label}</span>
        {description && <span className="block text-[13px] text-ink-3 mt-0.5">{description}</span>}
      </span>
    </label>
  )
}

export function Toggle({ checked, onChange, label, description, disabled }: {
  checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; disabled?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <div>
        <div className="text-sm text-ink">{label}</div>
        {description && <div className="text-[13px] text-ink-3 mt-0.5 max-w-lg">{description}</div>}
      </div>
      <button
        type="button" role="switch" aria-checked={checked} disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn('relative shrink-0 w-9 h-5 rounded-full border transition-colors disabled:opacity-50',
          checked ? 'bg-ink border-ink' : 'bg-paper-2 border-line-2')}
      >
        <span className={cn('absolute top-0.5 size-3.5 rounded-full bg-white shadow-[0_1px_1px_rgba(0,0,0,.2)] transition-[left]', checked ? 'left-[18px]' : 'left-0.5')} />
      </button>
    </div>
  )
}

/** Segmented control for 2–5 short options. */
export function Segmented<T extends string>({ value, onChange, options, size = 'md', className }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; size?: 'sm' | 'md'; className?: string
}) {
  return (
    <div className={cn('inline-flex p-0.5 bg-paper-2 border border-line rounded-sm', className)} role="radiogroup">
      {options.map(o => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cn('rounded-xs font-medium transition-colors', size === 'sm' ? 'h-6 px-2 text-[12px]' : 'h-7 px-3 text-[13px]',
            value === o.value ? 'bg-surface text-ink shadow-[0_0_0_1px_var(--color-line-2)]' : 'text-ink-3 hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- Tabs (underline) */

export function Tabs<T extends string>({ value, onChange, tabs, className }: {
  value: T; onChange: (v: T) => void; tabs: { value: T; label: ReactNode; count?: number }[]; className?: string
}) {
  return (
    <div className={cn('flex gap-5 border-b border-line overflow-x-auto scroll-thin', className)} role="tablist">
      {tabs.map(t => (
        <button key={t.value} role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn('relative h-10 text-sm whitespace-nowrap -mb-px border-b-2 transition-colors',
            value === t.value ? 'border-ink text-ink font-medium' : 'border-transparent text-ink-3 hover:text-ink')}>
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 font-mono text-[11px] text-ink-3">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- misc */

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex items-center h-5 px-1.5 rounded-xs border border-line-2 bg-surface font-mono text-[11px] text-ink-2">{children}</kbd>
}

export function Avatar({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  const initials = name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()
  return (
    <span className={cn('inline-flex items-center justify-center rounded-full bg-paper-2 border border-line-2 text-ink-2 font-medium shrink-0', className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>
      {initials}
    </span>
  )
}

export function EmptyState({ title, body, action, className }: { title: ReactNode; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('border border-dashed border-line-2 rounded-md px-6 py-10 text-center', className)}>
      <div className="text-sm font-medium">{title}</div>
      {body && <p className="text-[13px] text-ink-3 mt-1 max-w-sm mx-auto">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Callout({ tone = 'info', title, children, action, className }: {
  tone?: 'info' | 'warn' | 'bad' | 'good' | 'neutral'; title?: ReactNode; children?: ReactNode; action?: ReactNode; className?: string
}) {
  const bar = { info: 'border-l-info', warn: 'border-l-warn', bad: 'border-l-bad', good: 'border-l-good', neutral: 'border-l-ink-3' }[tone]
  return (
    <div className={cn('flex flex-col sm:flex-row sm:items-center gap-3 bg-surface border border-line border-l-[3px] rounded-sm px-4 py-3', bar, className)}>
      <div className="flex-1 text-[13.5px] text-ink-2">
        {title && <div className="font-medium text-ink">{title}</div>}
        {children}
      </div>
      {action}
    </div>
  )
}

/** Key/value stat used in summary rows. Numbers are rendered in mono. */
export function Stat({ label, value, sub, className }: { label: ReactNode; value: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <div className="text-[12.5px] text-ink-3">{label}</div>
      <div className="mt-1 font-mono text-[22px] leading-none tabular text-ink">{value}</div>
      {sub && <div className="mt-1.5 text-[12.5px] text-ink-3">{sub}</div>}
    </div>
  )
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('border-0 border-t border-line', className)} />
}

/** Simple modal dialog. */
export function Dialog({ open, onClose, title, children, footer, width = 480 }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: number
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="relative bg-surface border border-line-2 rounded-md w-full shadow-[0_12px_40px_-12px_rgba(22,24,29,.35)]" style={{ maxWidth: width }}>
        <div className="flex items-center justify-between px-5 h-12 border-b border-line">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <button onClick={onClose} className="text-ink-3 hover:text-ink p-1 -mr-1" aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
        </div>
        <div className="px-5 py-4 text-sm text-ink-2">{children}</div>
        {footer && <div className="flex justify-end gap-2 px-5 py-3 border-t border-line bg-paper/60 rounded-b-md">{footer}</div>}
      </div>
    </div>
  )
}
