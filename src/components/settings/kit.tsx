import { useState, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/primitives'
import { cn } from '@/lib/cn'

/** A settings block: heading + optional description on the left, controls on the right (stacked on mobile). */
export function Block({ title, description, children, className, id }: {
  title: ReactNode; description?: ReactNode; children: ReactNode; className?: string; id?: string
}) {
  return (
    <section id={id} className={cn('grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-8 py-6 border-b border-line last:border-b-0', className)}>
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-ink-3 leading-relaxed">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

/** Save button that confirms inline for a couple of seconds. */
export function SaveButton({ label = 'Save changes', dirty = true, onSave }: { label?: string; dirty?: boolean; onSave?: () => void }) {
  const [saved, setSaved] = useState(false)
  return (
    <div className="flex items-center gap-3">
      <Button variant="primary" size="sm" disabled={!dirty && !saved}
        onClick={() => { onSave?.(); setSaved(true); window.setTimeout(() => setSaved(false), 2200) }}>
        {label}
      </Button>
      {saved && <span className="inline-flex items-center gap-1 text-[13px] text-good"><Check size={14} strokeWidth={2} /> Saved</span>}
    </div>
  )
}

/** Small transient confirmation line used after an action (export requested, link sent, etc). */
export function Note({ children, tone = 'good' }: { children: ReactNode; tone?: 'good' | 'info' | 'warn' }) {
  const c = { good: 'text-good', info: 'text-info', warn: 'text-warn' }[tone]
  return <p className={cn('mt-2 text-[13px] flex items-start gap-1.5', c)}><Check size={14} strokeWidth={2} className="mt-0.5 shrink-0" />{children}</p>
}

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 })
