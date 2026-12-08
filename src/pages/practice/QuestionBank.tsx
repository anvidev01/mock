import { Fragment, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronRight, Code2, Search } from 'lucide-react'
import { Badge, Button, Input, PageHeader, Panel, Select, Textarea } from '@/components/ui/primitives'
import { Async, Spinner } from '@/components/app/kit'
import { BookmarkButton } from '@/pages/bookmarks/BookmarkButton'
import { useApi } from '@/lib/useApi'
import { api, ApiError, errorMessage, type PracticeAttempt, type PracticeList, type PracticeQuestion, type PracticeQuestionDetail, type PracticeType } from '@/lib/api'
import { cn } from '@/lib/cn'

type StatusFilter = 'all' | 'new' | 'attempted' | 'weak' | 'bookmarked'
type Diff = 'easy' | 'medium' | 'hard'
const diffLabel: Record<Diff, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }
const diffCls: Record<Diff, string> = { easy: 'text-ink-3', medium: 'text-ink-2', hard: 'text-ink font-medium' }

export default function QuestionBank() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [subject, setSubject] = useState('all')
  const [diff, setDiff] = useState<Diff | 'all'>('all')
  const [type, setType] = useState<PracticeType | 'all'>('all')
  const [company, setCompany] = useState('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [gapsOnly, setGapsOnly] = useState(false)
  const [open, setOpen] = useState<string | null>(params.get('open'))
  useEffect(() => { const t = window.setTimeout(() => setDebounced(q.trim()), 250); return () => window.clearTimeout(t) }, [q])

  const sp = new URLSearchParams()
  if (subject !== 'all') sp.set('subject', subject)
  if (diff !== 'all') sp.set('difficulty', diff)
  if (type !== 'all') sp.set('type', type)
  if (status !== 'all') sp.set('status', status)
  if (gapsOnly) sp.set('gaps', 'true')
  if (debounced) sp.set('q', debounced)
  const { data, error, loading, reload, setData } = useApi<PracticeList>(`/questions${sp.size ? `?${sp}` : ''}`)
  const list = (data?.questions ?? []).filter(x => company === 'all' || x.companies.includes(company))
  const summary = data?.summary

  const patch = (id: string, p: Partial<PracticeQuestion>) => data && setData({ ...data, questions: data.questions.map(x => x.id === id ? { ...x, ...p } : x) })
  const reset = () => { setQ(''); setSubject('all'); setDiff('all'); setType('all'); setCompany('all'); setStatus('all'); setGapsOnly(false) }
  const filtered = q || subject !== 'all' || diff !== 'all' || type !== 'all' || company !== 'all' || status !== 'all' || gapsOnly

  return (
    <div>
      <PageHeader eyebrow="Practise" title="Question bank"
        description="Curated SDE-1 interview questions. Coding problems open in the editor; the rest you answer in writing and can ask the AI to review."
        actions={summary && <div className="text-[13px] text-ink-3 font-mono tabular" data-testid="bank-summary">{summary.attempted} of {summary.total} attempted · {summary.weak} weak</div>} />

      <div className="space-y-3 mb-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center">
          <div className="relative md:w-80">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search questions or topics" aria-label="Search questions" className="pl-9" />
          </div>
          <button type="button" role="switch" aria-checked={gapsOnly} onClick={() => setGapsOnly(g => !g)}
            className={cn('inline-flex items-center gap-2.5 h-9 px-3 rounded-sm border text-[13px] self-start md:self-auto',
              gapsOnly ? 'border-ink bg-surface text-ink' : 'border-line-2 text-ink-2 hover:border-ink-4')}>
            <span className={cn('relative w-7 h-4 rounded-full border transition-colors', gapsOnly ? 'bg-ink border-ink' : 'bg-paper-2 border-line-2')}>
              <span className={cn('absolute top-[1px] size-3 rounded-full bg-white shadow-[0_1px_1px_rgba(0,0,0,.2)] transition-[left]', gapsOnly ? 'left-[13px]' : 'left-[1px]')} />
            </span>
            Recommended for your gaps
            {summary && <span className="font-mono text-[11.5px] text-ink-3">{summary.inGaps}</span>}
          </button>
          {gapsOnly && summary?.inGaps === 0 && <span className="text-[12.5px] text-ink-3">No open gaps yet. Finish an interview and its report will add them.</span>}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[repeat(5,minmax(0,170px))_auto] gap-2 items-center">
          <Select aria-label="Subject" value={subject} onChange={e => setSubject(e.target.value)}>
            <option value="all">All subjects</option>
            {(data?.subjects ?? []).map(s => <option key={s}>{s}</option>)}
          </Select>
          <Select aria-label="Difficulty" value={diff} onChange={e => setDiff(e.target.value as Diff | 'all')}>
            <option value="all">Any difficulty</option>
            <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
          </Select>
          <Select aria-label="Question type" value={type} onChange={e => setType(e.target.value as PracticeType | 'all')}>
            <option value="all">Any type</option>
            <option>Conceptual</option><option>Coding</option><option>Scenario</option><option>Behavioural</option>
          </Select>
          <Select aria-label="Company type" value={company} onChange={e => setCompany(e.target.value)}>
            <option value="all">Any company type</option>
            <option value="Product">Product</option><option value="Service">IT services</option><option value="Fintech">Fintech</option><option value="Startup">Startup</option>
          </Select>
          <Select aria-label="Status" value={status} onChange={e => setStatus(e.target.value as StatusFilter)}>
            <option value="all">Any status</option>
            <option value="new">New</option><option value="attempted">Attempted</option><option value="weak">Weak</option><option value="bookmarked">Bookmarked</option>
          </Select>
          {filtered && <Button variant="ghost" size="sm" onClick={reset} className="justify-self-start">Clear filters</Button>}
        </div>
      </div>

      <Async loading={loading && !data} error={error} onRetry={reload}>
        <Panel className="overflow-x-auto">
          <table className="w-full text-[13.5px] md:min-w-[760px]">
            <thead>
              <tr className="bg-paper-2 text-ink-3 text-[12px] text-left">
                <th className="w-10 h-9"><span className="sr-only">Bookmark</span></th>
                <th className="font-medium h-9 pr-3">Question</th>
                <th className="font-medium h-9 px-3 w-32 max-md:hidden">Subject</th>
                <th className="font-medium h-9 px-3 w-28 max-md:hidden">Type</th>
                <th className="font-medium h-9 px-3 w-20">Level</th>
                <th className="font-medium h-9 px-4 w-28">You</th>
              </tr>
            </thead>
            <tbody>
              {list.map(x => {
                const coding = x.type === 'Coding' && x.slug
                const isOpen = open === x.id && !coding
                return (
                  <Fragment key={x.id}>
                    <tr data-testid="bank-row" className={cn('border-t border-line hover:bg-paper/60 cursor-pointer', isOpen && 'bg-paper/60')}
                      onClick={() => coding ? navigate(`/app/practice/code/${x.slug}`) : setOpen(o => o === x.id ? null : x.id)}>
                      <td className="pl-3 py-2.5 align-top" onClick={e => e.stopPropagation()}>
                        <BookmarkButton key={x.bookmarkId ?? 'none'} kind="question" targetId={x.id} bookmarkId={x.bookmarkId} onChange={id => patch(x.id, { bookmarkId: id })} />
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-start gap-1.5">
                          {coding
                            ? <Code2 size={14} strokeWidth={1.75} className="mt-[3px] text-ink-3 shrink-0" aria-label="Coding" />
                            : <ChevronRight size={14} strokeWidth={1.75} className={cn('mt-[3px] text-ink-3 shrink-0 transition-transform', isOpen && 'rotate-90')} aria-hidden />}
                          <div>
                            <button type="button" className="text-left font-medium hover:underline underline-offset-4 decoration-line-2" aria-expanded={coding ? undefined : isOpen}>{x.title}</button>
                            <div className="mt-0.5 flex flex-wrap gap-x-2 text-[12px] text-ink-3">
                              {x.tags.map(t => <span key={t}>#{t.replace(/ /g, '-')}</span>)}
                              <span className="md:hidden">{x.subject} · {x.type}</span>
                              {x.gap && <span className="text-ink-2">in your gaps</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-ink-2 align-top max-md:hidden">{x.subject}</td>
                      <td className="px-3 py-2.5 text-ink-3 align-top max-md:hidden">{x.type}</td>
                      <td className={cn('px-3 py-2.5 align-top text-[13px]', diffCls[x.difficulty])}>{diffLabel[x.difficulty]}</td>
                      <td className="px-4 py-2.5 align-top"><StatusCell q={x} /></td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-paper/60">
                        <td />
                        <td colSpan={5} className="pb-4 pr-4"><AnswerPanel id={x.id} onAttempt={a => patch(x.id, { attempts: x.attempts + 1, lastScore: a.score, status: a.score !== null && a.score < 50 ? 'weak' : 'attempted' })} /></td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
          {list.length === 0 && (
            <div className="px-6 py-10 text-center text-[13.5px] text-ink-3">
              No questions match these filters. {filtered && <button type="button" onClick={reset} className="underline underline-offset-4 text-ink-2">Clear filters</button>}
            </div>
          )}
        </Panel>
        <div className="mt-3 text-[12.5px] text-ink-3">Showing <span className="font-mono">{list.length}</span> of {summary?.total ?? 0}. A question counts as weak when your latest AI-reviewed score is below 50.</div>
      </Async>
    </div>
  )
}

function StatusCell({ q }: { q: PracticeQuestion }) {
  if (q.status === 'new') return <span className="text-[12.5px] text-ink-3">Not tried</span>
  if (q.status === 'weak') return <span className="flex items-center gap-1.5"><Badge tone="bad">Weak</Badge><span className="font-mono text-[12px] text-ink-3">{q.lastScore}</span></span>
  return <span className="flex items-center gap-1.5"><Badge tone="neutral">Tried</Badge>{q.lastScore !== null && <span className="font-mono text-[12px] text-ink-3">{q.lastScore}</span>}</span>
}

export function FeedbackView({ a }: { a: PracticeAttempt }) {
  if (!a.feedback) return null
  const f = a.feedback
  return (
    <div className="mt-3 text-[13.5px]" data-testid="ai-feedback">
      <div className="flex items-center gap-2"><Badge tone={f.score >= 70 ? 'good' : f.score >= 50 ? 'neutral' : 'bad'}>Score {f.score}</Badge><span className="text-[12px] text-ink-3">AI review{a.model ? ` · ${a.model}` : ''}</span></div>
      <p className="mt-2 text-ink-2">{f.summary}</p>
      {f.complexity && <p className="mt-1 text-ink-3">Complexity: {f.complexity}</p>}
      {f.strengths.length > 0 && <><div className="eyebrow mt-3 mb-1">Strengths</div><ul className="list-disc pl-5 text-ink-2 space-y-0.5">{f.strengths.map(s => <li key={s}>{s}</li>)}</ul></>}
      {f.improvements.length > 0 && <><div className="eyebrow mt-3 mb-1">Improve</div><ul className="list-disc pl-5 text-ink-2 space-y-0.5">{f.improvements.map(s => <li key={s}>{s}</li>)}</ul></>}
    </div>
  )
}

/** Saves the attempt, then asks for AI review. If AI is unavailable (503) the attempt stays saved. */
export async function saveAndReview(key: string, answer: string, language?: string) {
  const { attempt } = await api.post<{ attempt: PracticeAttempt }>(`/questions/${key}/attempts`, { answer, ...(language ? { language } : {}) })
  try {
    const r = await api.post<{ attempt: PracticeAttempt }>(`/questions/${key}/attempts/${attempt.id}/feedback`)
    return { attempt: r.attempt, aiError: null as string | null }
  } catch (e) {
    return { attempt, aiError: e instanceof ApiError && e.status === 503 ? `Your answer is saved, but AI review is unavailable: ${errorMessage(e)}` : `Your answer is saved, but the review failed: ${errorMessage(e)}` }
  }
}

function AnswerPanel({ id, onAttempt }: { id: string; onAttempt: (a: PracticeAttempt) => void }) {
  const { data, error, loading, reload } = useApi<{ question: PracticeQuestionDetail }>(`/questions/${id}`)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ attempt: PracticeAttempt; aiError: string | null } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [showOutline, setShowOutline] = useState(false)
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const q = data?.question
  const prev = q?.attemptHistory[0]

  const submit = async () => {
    setBusy(true); setErr(null)
    try { const r = await saveAndReview(id, text.trim()); setResult(r); onAttempt(r.attempt) } catch (e) { setErr(errorMessage(e)) } finally { setBusy(false) }
  }

  return (
    <div className="mt-1 ml-5 border border-line bg-surface rounded-sm p-4 max-w-[760px] cursor-default" onClick={e => e.stopPropagation()}>
      {loading ? <Spinner /> : error ? <Async loading={false} error={error} onRetry={reload}>{null}</Async> : q && (
        <>
          {result ? (
            <div className="text-[13.5px]" role="status">
              <div className="font-medium">Answer saved ({result.attempt.answer.split(/\s+/).length} words)</div>
              {result.aiError ? <p className="mt-1 text-ink-3">{result.aiError}</p> : <FeedbackView a={result.attempt} />}
              <Button size="sm" variant="ghost" className="mt-2 -ml-2" onClick={() => { setResult(null); setText('') }}>Try again</Button>
            </div>
          ) : (
            <div>
              <Textarea value={text} onChange={e => setText(e.target.value)} rows={5} aria-label="Your answer" placeholder="Write it the way you would say it in the interview." />
              <div className="mt-2 flex items-center gap-2">
                <Button size="sm" variant="primary" disabled={words < 5 || busy} onClick={submit}>{busy ? 'Saving and reviewing…' : 'Submit for review'}</Button>
                <span className="text-[12.5px] text-ink-3">Aim for what you would say in 60 to 90 seconds.</span>
                <span className="ml-auto font-mono text-[12px] text-ink-3">{words} words</span>
              </div>
              {err && <p role="alert" className="mt-2 text-[13px] text-bad">{err}</p>}
              {prev && <p className="mt-3 text-[12.5px] text-ink-3">Last attempt {new Date(prev.createdAt).toLocaleDateString()}{prev.score !== null ? ` · score ${prev.score}` : ' · not reviewed'} · {q.attemptHistory.length} attempt{q.attemptHistory.length === 1 ? '' : 's'} so far</p>}
            </div>
          )}
          {q.outline.length > 0 && (
            <div className="mt-4 pt-3 border-t border-line">
              <button type="button" onClick={() => setShowOutline(s => !s)} className="text-[12.5px] text-ink-2 underline underline-offset-4 decoration-line-2 hover:decoration-ink" aria-expanded={showOutline}>
                {showOutline ? 'Hide' : 'Show'} what a good answer covers
              </button>
              {showOutline && <ul className="mt-2 space-y-1 text-[13px] text-ink-2 list-disc pl-5 marker:text-ink-4">{q.outline.map(o => <li key={o}>{o}</li>)}</ul>}
            </div>
          )}
        </>
      )}
    </div>
  )
}

