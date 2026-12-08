import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Search } from 'lucide-react'
import { Badge, EmptyState, Input, PageHeader, Panel, Segmented } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import { useApi } from '@/lib/useApi'
import type { LibraryList } from '@/lib/api'
import { cn } from '@/lib/cn'

type Scope = 'all' | 'notes' | 'external'
const monthYear = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', year: 'numeric' })

export default function Library() {
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [subject, setSubject] = useState('all')
  const [scope, setScope] = useState<Scope>('all')
  useEffect(() => { const t = window.setTimeout(() => setDebounced(q.trim()), 250); return () => window.clearTimeout(t) }, [q])

  const params = new URLSearchParams()
  if (subject !== 'all') params.set('subject', subject)
  if (debounced) params.set('q', debounced)
  const { data, error, loading, reload } = useApi<LibraryList>(`/library/articles${params.size ? `?${params}` : ''}`)
  const subjects = useApi<LibraryList>('/library/articles').data?.subjects ?? []
  const articles = data?.articles ?? []
  const refs = data?.references ?? []

  return (
    <div>
      <PageHeader eyebrow="Prepare" title="Library"
        description="Short notes written for interview prep, plus the external sources we would point a junior engineer to. Each note shows when its content was last reviewed." />

      <div className="grid gap-8 lg:grid-cols-[188px_minmax(0,1fr)]">
        <nav aria-label="Subjects" className="min-w-0 lg:sticky lg:top-20 self-start">
          <div className="eyebrow mb-2 hidden lg:block">Subject</div>
          <ul className="flex lg:flex-col gap-1 overflow-x-auto scroll-thin -mx-1 px-1 pb-1 lg:pb-0">
            {['all', ...subjects].map(s => (
              <li key={s} className="shrink-0">
                <button type="button" onClick={() => setSubject(s)} aria-current={subject === s}
                  className={cn('w-full flex items-center h-8 px-2.5 rounded-sm text-[13.5px] whitespace-nowrap',
                    subject === s ? 'bg-surface text-ink font-medium shadow-[0_0_0_1px_var(--color-line)]' : 'text-ink-2 hover:bg-paper-2')}>
                  {s === 'all' ? 'All subjects' : s}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center mb-5">
            <div className="relative sm:w-80">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
              <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search notes" aria-label="Search the library" className="pl-9" />
            </div>
            <Segmented value={scope} onChange={setScope} size="sm" options={[{ value: 'all', label: 'All' }, { value: 'notes', label: 'Notes' }, { value: 'external', label: 'External' }]} />
          </div>

          <Async loading={loading} error={error} onRetry={reload}>
            {scope !== 'external' && (
              <section className="mb-8">
                <h2 className="eyebrow mb-2">Notes · {articles.length}</h2>
                {articles.length === 0 ? <EmptyState title="No notes match" body={debounced ? `Nothing in the library mentions "${debounced}".` : 'No notes for this subject yet.'} /> : (
                  <Panel>
                    <ul className="divide-y divide-line">
                      {articles.map(n => (
                        <li key={n.id}>
                          <Link to={`/app/library/${n.slug}`} className="block px-4 py-3.5 hover:bg-paper/60">
                            <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
                              <Badge tone="neutral">{n.subject}</Badge>
                              <span>{n.minutes} min read</span>
                              <span>· Last reviewed {monthYear(n.reviewedOn)}</span>
                            </div>
                            <div className="mt-1 text-[14.5px] font-medium">{n.title}</div>
                            <p className="mt-0.5 text-[13px] text-ink-2">{n.summary}</p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Panel>
                )}
              </section>
            )}
            {scope !== 'notes' && !debounced && refs.length > 0 && (
              <section>
                <h2 className="eyebrow mb-2">External references · {refs.length}</h2>
                <Panel>
                  <ul className="divide-y divide-line">
                    {refs.map(r => (
                      <li key={r.id} className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
                          <Badge tone="neutral">{r.subject}</Badge><span>{r.kind}</span><span>· {r.source}</span>{!r.free && <span>· paid</span>}
                        </div>
                        <a href={r.url} target="_blank" rel="noreferrer noopener" className="mt-1 inline-flex items-center gap-1 text-[14px] font-medium hover:underline underline-offset-4">
                          {r.title} <ArrowUpRight size={13} className="text-ink-3" />
                        </a>
                        <p className="mt-0.5 text-[13px] text-ink-2">{r.note}</p>
                      </li>
                    ))}
                  </ul>
                </Panel>
              </section>
            )}
          </Async>
        </div>
      </div>
    </div>
  )
}
