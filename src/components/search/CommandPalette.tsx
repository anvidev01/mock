import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'

interface Item { group: string; title: string; meta: string; to: string }

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const label = (t: string) => t.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())

/** Builds the search index from the signed-in user's own data. A source that fails is simply left out. */
async function loadIndex(): Promise<Item[]> {
  const safe = <T,>(p: string, map: (d: T) => Item[]) => api.get<T>(p).then(map).catch(() => [] as Item[])
  const groups = await Promise.all([
    safe<{ interviews: { id: string; type: string; status: string; createdAt: string; reportId: string | null }[] }>('/interviews', d =>
      d.interviews.map(i => ({ group: 'Interviews', title: `${label(i.type)} interview`, meta: `${day(i.createdAt)} · ${label(i.status)}`, to: i.reportId ? `/app/interviews/${i.id}/report` : '/app/interviews' }))),
    safe<{ gaps: { subject: string; competency: string; subtopic: string }[] }>('/learning/gaps', d =>
      d.gaps.map(g => ({ group: 'Topics', title: g.subtopic, meta: `${g.subject} · ${g.competency}`, to: '/app/learn' }))),
    safe<{ articles: { slug: string; title: string; subject: string; minutes: number }[] }>('/library/articles', d =>
      d.articles.map(n => ({ group: 'Library', title: n.title, meta: `${n.subject} · ${n.minutes} min`, to: `/app/library/${n.slug}` }))),
    safe<{ questions: { slug: string | null; title: string; subject: string; difficulty: string; type: string }[] }>('/questions', d =>
      d.questions.map(q => ({ group: 'Questions', title: q.title, meta: `${q.subject} · ${q.difficulty}`, to: q.type.toLowerCase() === 'coding' && q.slug ? `/app/practice/code/${q.slug}` : '/app/practice' }))),
    safe<{ jds: { id: string; title: string; createdAt: string }[] }>('/jd', d =>
      d.jds.map(j => ({ group: 'Jobs', title: j.title, meta: `Added ${day(j.createdAt)}`, to: `/app/jobs/${j.id}` }))),
  ])
  return groups.flat()
}

/** Global search over sessions, topics, library notes, questions and saved JDs. Opens with "/" outside inputs. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const nav = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const [index, setIndex] = useState<Item[] | null>(null)

  useEffect(() => {
    if (!open) return
    let live = true
    loadIndex().then(items => { if (live) setIndex(items) })
    return () => { live = false }
  }, [open])

  useEffect(() => { if (open) { setQ(''); setSel(0); requestAnimationFrame(() => input.current?.focus()) } }, [open])

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
    const all = index ?? []
    const hits = terms.length ? all.filter(i => terms.every(t => `${i.title} ${i.meta} ${i.group}`.toLowerCase().includes(t))) : all.filter(i => i.group === 'Interviews').slice(0, 5)
    return hits.slice(0, 12)
  }, [q, index])

  if (!open) return null
  const go = (i: Item) => { onClose(); nav(i.to) }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="relative w-full max-w-[560px] bg-surface border border-line-2 rounded-md shadow-[0_12px_40px_-12px_rgba(22,24,29,.35)]">
        <div className="flex items-center gap-2 px-4 h-12 border-b border-line">
          <Search size={16} className="text-ink-3" aria-hidden />
          <input ref={input} value={q} onChange={e => { setQ(e.target.value); setSel(0) }}
            onKeyDown={e => {
              if (e.key === 'Escape') onClose()
              else if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, results.length - 1)) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)) }
              else if (e.key === 'Enter' && results[sel]) go(results[sel])
            }}
            placeholder="Search interviews, topics, notes, questions, jobs" aria-label="Search"
            className="flex-1 bg-transparent outline-none text-[14.5px] placeholder:text-ink-3" />
        </div>
        <ul role="listbox" className="max-h-[50vh] overflow-y-auto scroll-thin py-1">
          {results.length === 0 && <li className="px-4 py-6 text-center text-[13.5px] text-ink-3">{index === null ? 'Loading' : q ? `Nothing matches "${q}".` : 'No interviews yet. Type to search topics, notes, questions and jobs.'}</li>}
          {results.map((r, i) => (
            <li key={r.group + r.to + r.title} role="option" aria-selected={i === sel}>
              <button type="button" onMouseEnter={() => setSel(i)} onClick={() => go(r)}
                className={cn('w-full text-left px-4 py-2 flex items-baseline gap-3', i === sel && 'bg-paper-2')}>
                <span className="w-20 shrink-0 text-[12px] text-ink-3">{r.group}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] text-ink truncate">{r.title}</span>
                  <span className="block text-[12.5px] text-ink-3 truncate">{r.meta}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Binds "/" to open the palette, ignored while typing in a field. */
export function useSlashShortcut(open: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"]')) return
      e.preventDefault(); open()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
}
