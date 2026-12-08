import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import { MissingRecord } from '@/components/ui/MissingRecord'
import { BookmarkButton } from '@/pages/bookmarks/BookmarkButton'
import { useApi } from '@/lib/useApi'
import { api, ApiError, errorMessage, type ArticleDetail } from '@/lib/api'
import { cn } from '@/lib/cn'

type Block = { kind: 'h2'; id: string; text: string } | { kind: 'p'; text: string } | { kind: 'ul'; items: string[] } | { kind: 'code'; text: string }

/** Parses the light markdown used by library bodies: "## " headings, "- " bullets, ``` fences, blank-line paragraphs. */
function parseBody(body: string): Block[] {
  const out: Block[] = []
  const lines = body.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    if (l.startsWith('```')) {
      const code: string[] = []
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) code.push(lines[i])
      out.push({ kind: 'code', text: code.join('\n') })
    } else if (l.startsWith('## ')) {
      const text = l.slice(3).trim()
      out.push({ kind: 'h2', text, id: text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') })
    } else if (l.startsWith('- ')) {
      const last = out[out.length - 1]
      if (last?.kind === 'ul') last.items.push(l.slice(2)); else out.push({ kind: 'ul', items: [l.slice(2)] })
    } else if (l.trim()) {
      const last = out[out.length - 1]
      if (last?.kind === 'p' && lines[i - 1]?.trim()) last.text += ' ' + l.trim(); else out.push({ kind: 'p', text: l.trim() })
    }
  }
  return out
}

const monthYear = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

export default function Article() {
  const { slug = '' } = useParams()
  const { data, error, loading, reload } = useApi<{ article: ArticleDetail }>(`/library/articles/${encodeURIComponent(slug)}`)
  if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
    return <MissingRecord back="/app/library" backLabel="Library" title="Note not found" body={`There is no library note at "${slug}".`} />
  }
  return <Async loading={loading} error={error} onRetry={reload}>{data && <ArticleBody a={data.article} />}</Async>
}

function ArticleBody({ a }: { a: ArticleDetail }) {
  const blocks = useMemo(() => parseBody(a.body), [a.body])
  const toc = blocks.filter((b): b is Extract<Block, { kind: 'h2' }> => b.kind === 'h2')
  const [active, setActive] = useState(toc[0]?.id ?? '')

  useEffect(() => {
    const onScroll = () => {
      let cur = toc[0]?.id ?? ''
      for (const t of toc) { const el = document.getElementById(t.id); if (el && el.getBoundingClientRect().top < 140) cur = t.id }
      setActive(cur)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [toc])

  return (
    <div>
      <Link to="/app/library" className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink mb-5"><ArrowLeft size={14} /> Library</Link>
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_240px]">
        <article className="min-w-0 max-w-[700px]">
          <header className="pb-6 mb-8 border-b border-line">
            <div className="eyebrow mb-2">{a.subject} · {a.minutes} min read</div>
            <h1 className="text-[28px] leading-[1.2] font-semibold tracking-[-0.015em]">{a.title}</h1>
            <p className="mt-3 text-[16px] leading-relaxed text-ink-2">{a.summary}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-ink-3">
              <span>Last reviewed <span className="text-ink-2">{monthYear(a.reviewedOn)}</span> by <span className="text-ink-2">{a.reviewer}</span></span>
              <BookmarkButton kind="article" targetId={a.id} bookmarkId={a.bookmarkId} label="Save note" className="ml-auto" />
            </div>
          </header>

          <div className="text-[15px] leading-[1.7] text-ink">
            {blocks.map((b, i) => b.kind === 'h2' ? <H2 key={i} id={b.id}>{b.text}</H2>
              : b.kind === 'p' ? <p key={i} className="my-3">{b.text}</p>
              : b.kind === 'ul' ? <ul key={i} className="my-3 list-disc pl-5 space-y-1 marker:text-ink-4">{b.items.map((t, j) => <li key={j}>{t}</li>)}</ul>
              : <pre key={i} className="my-4 font-mono text-[12.5px] bg-paper-2 border border-line rounded-sm p-3 overflow-x-auto">{b.text}</pre>)}
          </div>

          <Feedback a={a} />

          {a.related.length > 0 && (
            <section className="mt-10">
              <h2 className="text-[15px] font-semibold mb-2">Practise this</h2>
              <ul className="border-t border-line">
                {a.related.map(r => (
                  <li key={r.id} className="border-b border-line">
                    <Link to={r.practiceType === 'Coding' ? `/app/practice/code/${r.slug}` : `/app/practice?open=${r.id}`} className="flex items-center gap-3 py-2.5 text-[14px] hover:text-ink group">
                      <span className="flex-1 group-hover:underline underline-offset-4 decoration-line-2">{r.title}</span>
                      <span className="text-[12.5px] text-ink-3 capitalize">{r.difficulty}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {a.references.length > 0 && (
            <p className="mt-4 text-[13px] text-ink-3">
              Further reading:{' '}
              {a.references.map((r, i) => (
                <span key={r.id}>{i > 0 && ' · '}<a className="underline underline-offset-4 decoration-line-2 hover:decoration-ink inline-flex items-center gap-0.5" href={r.url} target="_blank" rel="noreferrer noopener">{r.title}<ArrowUpRight size={12} /></a></span>
              ))}
            </p>
          )}
        </article>

        <aside className="hidden xl:block">
          <div className="sticky top-20 space-y-6">
            {toc.length > 0 && (
              <nav aria-label="On this page">
                <div className="eyebrow mb-2">On this page</div>
                <ol className="space-y-0.5 border-l border-line">
                  {toc.map(t => (
                    <li key={t.id}>
                      <a href={`#${t.id}`} className={cn('block -ml-px pl-3 py-1 text-[13px] border-l', active === t.id ? 'border-ink text-ink font-medium' : 'border-transparent text-ink-3 hover:text-ink')}>{t.text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <div className="text-[12.5px] text-ink-3 border-t border-line pt-4 space-y-1">
              <div className="text-ink-2 font-medium">{a.reviewer}</div>
              <div>Content reviewed {monthYear(a.reviewedOn)}.</div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function H2({ id, children }: { id: string; children: ReactNode }) {
  return <h2 id={id} className="scroll-mt-20 mt-10 mb-3 text-[19px] font-semibold leading-snug">{children}</h2>
}

function Feedback({ a }: { a: ArticleDetail }) {
  const [mine, setMine] = useState<boolean | null>(a.myFeedback)
  const [count, setCount] = useState(a.helpfulCount)
  const [err, setErr] = useState<string | null>(null)
  const send = async (helpful: boolean) => {
    setErr(null)
    try {
      const r = await api.post<{ myFeedback: boolean; helpfulCount: number }>(`/library/articles/${a.slug}/feedback`, { helpful })
      setMine(r.myFeedback); setCount(r.helpfulCount)
    } catch (e) { setErr(errorMessage(e)) }
  }
  return (
    <section className="mt-12 border border-line rounded-md bg-surface px-5 py-4" aria-live="polite">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[14px] font-medium">Was this helpful?</span>
        <div className="flex gap-1.5">
          <Button size="sm" variant={mine === true ? 'primary' : 'secondary'} aria-pressed={mine === true} onClick={() => send(true)}>Yes</Button>
          <Button size="sm" variant={mine === false ? 'primary' : 'secondary'} aria-pressed={mine === false} onClick={() => send(false)}>Not really</Button>
        </div>
        <span className="text-[12.5px] text-ink-3 sm:ml-auto font-mono" data-testid="helpful-count">{count} found it useful</span>
      </div>
      {mine !== null && <p className="mt-2 text-[13px] text-ink-2">Thanks, your answer is saved. You can change it any time.</p>}
      {err && <p role="alert" className="mt-2 text-[13px] text-bad">{err}</p>}
    </section>
  )
}
