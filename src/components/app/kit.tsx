import type { ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Callout } from '@/components/ui/primitives'
import { errorMessage } from '@/lib/api'

/** Loading / error / content switch for API-backed sections. */
export function Async({ loading, error, children, onRetry }: { loading: boolean; error: unknown; children: ReactNode; onRetry?: () => void }) {
  if (error) return <ErrorNote error={error} onRetry={onRetry} />
  if (loading) return <Spinner />
  return <>{children}</>
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return <div className="flex items-center gap-2 py-10 justify-center text-[13px] text-ink-3"><LoaderCircle size={16} className="animate-spin" /> {label}</div>
}

export function ErrorNote({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  if (!error) return null
  return (
    <Callout tone="bad" className={className} title="Something went wrong"
      action={onRetry && <button onClick={onRetry} className="text-[13px] underline underline-offset-2">Try again</button>}>
      <span role="alert">{errorMessage(error)}</span>
    </Callout>
  )
}

export function ScoreBar({ value, max = 100 }: { value: number; max?: number }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-paper-2 overflow-hidden" aria-hidden>
      <div className="h-full bg-ink" style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }} />
    </div>
  )
}
