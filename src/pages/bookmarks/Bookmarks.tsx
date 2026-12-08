import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Trash2 } from 'lucide-react'
import { Badge, Button, EmptyState, Input, PageHeader, Tabs, Textarea, ButtonLink } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import { useApi } from '@/lib/useApi'
import { api, errorMessage, fmtDate, type BookmarkItem, type BookmarkKind } from '@/lib/api'

type TabVal = 'all' | BookmarkKind
const singular: Record<BookmarkKind, string> = { question: 'Question', article: 'Article', turn: 'Report moment' }

export default function Bookmarks() {
  const { data, error, loading, reload, setData } = useApi<{ bookmarks: BookmarkItem[] }>('/bookmarks')
  const items = data?.bookmarks ?? []
  const [tab, setTab] = useState<TabVal>('all')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [opError, setOpError] = useState<string | null>(null)

  const query = q.trim().toLowerCase()
  const visible = items.filter(b => (tab === 'all' || b.kind === tab) &&
    (!query || [b.target.title, b.note ?? '', b.target.subtitle ?? ''].some(s => s.toLowerCase().includes(query))))
  const count = (k: BookmarkKind) => items.filter(b => b.kind === k).length

  const remove = async (id: string) => {
    setOpError(null)
    try { await api.del(`/bookmarks/${id}`); setData({ bookmarks: items.filter(b => b.id !== id) }) } catch (e) { setOpError(errorMessage(e)) }
  }
  const saveNote = async (b: BookmarkItem) => {
    setOpError(null)
    try {
      await api.post('/bookmarks', { kind: b.kind, targetId: b.targetId, note: draft.trim() || undefined })
      setData({ bookmarks: items.map(x => x.id === b.id ? { ...x, note: draft.trim() || null } : x) }); setEditing(null)
    } catch (e) { setOpError(errorMessage(e)) }
  }

  return (
    <div className="max-w-4xl">
      <PageHeader title="Bookmarks" description="Questions, library notes and interview answers you saved to come back to." />
      <Async loading={loading} error={error} onRetry={reload}>
        {items.length === 0 ? (
          <EmptyState title="No bookmarks yet" body="Use the bookmark icon on a question, a library note or an answer in an interview report."
            action={<ButtonLink to="/app/practice" variant="secondary" size="sm">Open the question bank</ButtonLink>} />
        ) : (
          <>
            <Tabs value={tab} onChange={setTab} className="mb-4" tabs={[
              { value: 'all', label: 'All', count: items.length },
              { value: 'question', label: 'Questions', count: count('question') },
              { value: 'article', label: 'Articles', count: count('article') },
              { value: 'turn', label: 'Report moments', count: count('turn') },
            ]} />
            <div className="relative mb-4 md:w-80">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
              <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search bookmarks" aria-label="Search bookmarks" className="pl-9" />
            </div>
            {opError && <p role="alert" className="mb-3 text-[13px] text-bad">{opError}</p>}
            {visible.length === 0 ? <p className="text-[13.5px] text-ink-3">Nothing matches.</p> : (
              <ul className="divide-y divide-line border border-line rounded-md bg-surface" aria-label="Bookmarks">
                {visible.map(b => (
                  <li key={b.id} className="px-4 py-3.5" data-testid="bookmark-item">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
                          <Badge tone="neutral">{singular[b.kind]}</Badge>
                          {b.target.subtitle && <span>{b.target.subtitle}</span>}
                          <span>· saved {fmtDate(b.createdAt)}</span>
                        </div>
                        {b.target.link
                          ? <Link to={b.target.link} className="mt-1 block text-[14px] font-medium hover:underline underline-offset-4">{b.target.title}</Link>
                          : <div className="mt-1 text-[14px] font-medium">{b.target.title}</div>}
                        {b.target.excerpt && <p className="mt-1 text-[13px] text-ink-2 line-clamp-2">“{b.target.excerpt}”</p>}
                        {editing === b.id ? (
                          <div className="mt-2">
                            <Textarea value={draft} onChange={e => setDraft(e.target.value)} rows={2} aria-label="Note" autoFocus />
                            <div className="mt-1.5 flex gap-2">
                              <Button size="sm" variant="primary" onClick={() => saveNote(b)}>Save note</Button>
                              <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                            </div>
                          </div>
                        ) : (
                          <button type="button" className="mt-1 text-left text-[13px] text-ink-3 hover:text-ink-2" onClick={() => { setEditing(b.id); setDraft(b.note ?? '') }}>
                            {b.note ? <span className="text-ink-2">{b.note}</span> : 'Add a note'}
                          </button>
                        )}
                      </div>
                      <button type="button" onClick={() => remove(b.id)} aria-label={`Remove bookmark ${b.target.title}`} className="p-1.5 rounded-xs text-ink-3 hover:text-ink hover:bg-paper-2"><Trash2 size={15} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Async>
    </div>
  )
}
