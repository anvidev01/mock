import { useState } from 'react'
import { Bookmark } from 'lucide-react'
import { errorMessage, toggleBookmark, type BookmarkKind } from '@/lib/api'
import { cn } from '@/lib/cn'

/** Bookmark toggle backed by /bookmarks. Keeps its own id state; reports changes via onChange. */
export function BookmarkButton({ kind, targetId, bookmarkId, onChange, label, size = 15, className }: {
  kind: BookmarkKind; targetId: string; bookmarkId: string | null; onChange?: (id: string | null) => void; label?: string; size?: number; className?: string
}) {
  const [id, setId] = useState(bookmarkId)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const on = !!id
  const click = async () => {
    setBusy(true); setErr(null)
    try { const next = await toggleBookmark(kind, targetId, id); setId(next); onChange?.(next) } catch (e) { setErr(errorMessage(e)) } finally { setBusy(false) }
  }
  return (
    <button type="button" onClick={click} disabled={busy} aria-pressed={on} aria-label={on ? 'Remove bookmark' : 'Bookmark'} title={err ?? (on ? 'Remove bookmark' : 'Bookmark')}
      className={cn('inline-flex items-center gap-1.5 p-1 rounded-xs hover:bg-paper-2 disabled:opacity-60', on ? 'text-ink' : 'text-ink-3 hover:text-ink-2', err && 'text-bad', className)}>
      <Bookmark size={size} strokeWidth={1.75} fill={on ? 'currentColor' : 'none'} />
      {label && <span className="text-[13px]">{on ? 'Saved' : label}</span>}
    </button>
  )
}
