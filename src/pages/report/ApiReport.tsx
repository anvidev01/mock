import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { Badge, Button, ButtonLink, Callout, EvidenceTag, Panel, PanelHeader } from '@/components/ui/primitives'
import { Meter } from '@/components/ui/charts'
import { ErrorNote } from '@/components/app/kit'
import { cn } from '@/lib/cn'
import { TurnBookmark } from '@/pages/bookmarks/TurnBookmark'
import { api, ApiError, fmtDate, type Gap, type InterviewState, type Report } from '@/lib/api'

const sevTone = { high: 'bad', medium: 'warn', low: 'neutral' } as const
const sevRank = { high: 0, medium: 1, low: 2 }
const WEAK = 60

/** Highlight the first quoted phrase found verbatim in the answer. */
function marked(answer: string, quotes: string[]): ReactNode {
  for (const q of quotes) {
    const i = answer.toLowerCase().indexOf(q.toLowerCase())
    if (q && i >= 0) return <>{answer.slice(0, i)}<mark className="mark text-ink">{answer.slice(i, i + q.length)}</mark>{answer.slice(i + q.length)}</>
  }
  return answer
}

/** Report for a real interview (route param is the interview id). Generates it via /finish if needed. */
export default function ApiReport() {
  const { id } = useParams()
  const nav = useNavigate()
  const [state, setState] = useState<InterviewState | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [gaps, setGaps] = useState<Gap[]>([])
  const [phase, setPhase] = useState<'loading' | 'generating' | 'done' | 'error'>('loading')
  const [error, setError] = useState<unknown>(null)
  const [reassessing, setReassessing] = useState(false)

  const inflight = useRef<string | null>(null)
  const load = useCallback(async () => {
    // StrictMode runs effects twice in dev; never fire /finish twice for the same interview.
    if (inflight.current === id) return
    inflight.current = id ?? null
    setError(null); setPhase('loading')
    try {
      const s = await api.get<InterviewState>(`/interviews/${id}`)
      setState(s)
      let reportId = s.reportId
      if (!reportId) {
        setPhase('generating')
        reportId = (await api.post<{ report: Report }>(`/interviews/${id}/finish`)).report.id
      }
      const r = await api.get<{ report: Report; gaps: Gap[] }>(`/reports/${reportId}`)
      setReport(r.report); setGaps(r.gaps); setPhase('done')
    } catch (e) { setError(e); setPhase('error') }
    inflight.current = null
  }, [id])
  useEffect(() => { void load() }, [load])

  async function reassess() {
    if (!report) return
    setReassessing(true)
    try {
      const s = await api.post<InterviewState>(`/reports/${report.id}/reassess`)
      nav(`/app/interviews/live?id=${s.interview.id}`)
    } catch (e) { setError(e); setReassessing(false) }
  }

  if (phase === 'loading' || phase === 'generating') {
    return (
      <div className="py-24 text-center" data-testid="report-generating">
        <LoaderCircle size={22} className="animate-spin mx-auto text-ink-3" />
        <p className="mt-3 text-[14px] text-ink-2">{phase === 'generating' ? 'Generating your report. Every score is checked against quotes from your answers; this can take up to a minute.' : 'Loading report…'}</p>
      </div>
    )
  }
  if (phase === 'error' || !report) {
    const noAnswers = error instanceof ApiError && error.code === 'no_answers'
    return (
      <div className="max-w-xl py-10">
        {noAnswers ? <Callout tone="neutral" title="No report for this interview">No answers were given, so there was nothing to evaluate.</Callout>
          : <ErrorNote error={error} onRetry={load} />}
        <div className="mt-4"><ButtonLink to="/app/interviews">Back to interviews</ButtonLink></div>
      </div>
    )
  }

  const turns = state?.turns ?? []
  const turnById = new Map(turns.map(t => [t.id, t]))
  const full = report.level === 'full'
  const dims = (report.dimensions ?? []).filter(d => d.weight > 0)
  const assessed = dims.filter(d => d.assessed && d.score !== null).sort((a, b) => b.score! - a.score!)
  const best = assessed[0]
  const worst = assessed.length > 1 ? assessed[assessed.length - 1] : undefined
  const weakQuotes = assessed.filter(d => d.score! < WEAK).flatMap(d => d.claims)
  const openGaps = gaps.filter(g => g.status === 'open').sort((a, b) => sevRank[a.severity] - sevRank[b.severity])
  const answeredCount = turns.filter(t => t.answer).length
  // One sentence is often evidence for several dimensions: print it once, then only the comment.
  const seen = new Set<string>()
  const firstUse = new Set(dims.flatMap(d => d.claims).filter(c => !seen.has(c.quote) && !!seen.add(c.quote)))
  return (
    <div data-testid="report">
      <div className="mb-3 text-[12.5px] text-ink-3"><Link to="/app/interviews" className="hover:text-ink">Interviews</Link> / {fmtDate(report.createdAt)}</div>
      <ErrorNote error={error} className="mb-4" />

      <section className="bg-pine text-white rounded-lg p-6 md:p-8 mb-6 grid gap-6 md:grid-cols-[200px_1fr] md:gap-10">
        <div>
          <div className="text-[13px] text-white/65">Overall, out of 100</div>
          <div className="mt-2 font-mono text-[72px] leading-none text-mark" data-testid="overall-score">{report.overall}</div>
          <div className="mt-4 h-1.5 rounded-full bg-white/15" aria-hidden><div className="h-full rounded-full bg-mark" style={{ width: `${report.overall}%` }} /></div>
          <div className="mt-3 text-[12.5px] text-white/60">{answeredCount} answer{answeredCount === 1 ? '' : 's'} evaluated</div>
        </div>
        <div className="min-w-0 order-first md:order-none">
          <h1 className="text-[24px] md:text-[30px] font-semibold leading-tight">{report.type} interview report</h1>
          <p className="mt-3 font-serif text-[17px] leading-relaxed text-white/90">{report.summary}</p>
          {best && (
            <dl className="mt-5 pt-4 border-t border-white/15 flex flex-wrap gap-x-10 gap-y-3 text-[13px]">
              <div><dt className="text-white/55">Strongest</dt><dd className="mt-0.5 font-medium">{best.name} <span className="font-mono">{best.score}</span></dd></div>
              {worst && <div><dt className="text-white/55">Weakest</dt><dd className="mt-0.5 font-medium">{worst.name} <span className="font-mono">{worst.score}</span></dd></div>}
            </dl>
          )}
        </div>
      </section>

      <Panel className="mb-6">
        <PanelHeader title="What to do next" />
        <div className="p-5 flex flex-col md:flex-row md:items-center gap-4">
          <p className="flex-1 text-[14.5px] text-ink-2">
            {openGaps.length ? <>Start with <span className="mark font-semibold text-ink">{openGaps[0].subtopic}</span> ({openGaps[0].subject}). {full ? 'Study it, then reassess; reassessments do not use an interview credit.' : 'Practise it, then take another interview.'}</>
              : 'No open gaps from this one. Take another round at a harder level or a different type.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {full && openGaps.length > 0 ? (
              <>
                <Button variant="primary" onClick={reassess} disabled={reassessing}>{reassessing && <LoaderCircle size={14} className="animate-spin" />}Reassess my gaps</Button>
                <ButtonLink to="/app/learn">Open learning plan</ButtonLink>
              </>
            ) : (
              <>
                <ButtonLink variant="primary" to={openGaps.length ? `/app/interviews/new?focus=${encodeURIComponent(openGaps[0].subtopic)}` : '/app/interviews/new'}>{openGaps.length ? 'Practise this' : 'New interview'}</ButtonLink>
                <ButtonLink to="/app/practice">Question bank</ButtonLink>
              </>
            )}
          </div>
        </div>
      </Panel>

      {full && report.dimensions ? (
        <Panel className="mb-6">
          <PanelHeader title="Dimension scores" meta={<span className="hidden sm:inline">{report.droppedClaims ? `${report.droppedClaims} unverifiable claims dropped` : 'quotes checked against your answers'}</span>} />
          <ul className="divide-y divide-line">
            {dims.map(d => (
              <li key={d.key} className="px-4 md:px-5 py-4">
                <div className="grid grid-cols-[1fr_auto] md:grid-cols-[256px_1fr_44px] items-center gap-x-4 gap-y-2">
                  <span className="text-[14px] font-medium">{d.name}<span className="ml-2 text-[11.5px] font-normal text-ink-3 whitespace-nowrap">weight {d.weight}</span></span>
                  {d.assessed && d.score !== null ? <>
                    <div className="order-last col-span-2 md:order-none md:col-span-1"><Meter value={d.score} height={8} label={d.name} /></div>
                    <span className="font-mono text-[18px] text-right">{d.score}</span>
                  </> : <span className="md:col-span-2"><EvidenceTag status="unassessed" /></span>}
                </div>
                {d.claims.length > 0 && (
                  <ul className="mt-3 space-y-2.5 md:ml-[272px]">
                    {d.claims.map((c, i) => <li key={i}>
                      {firstUse.has(c) && <q className={cn('font-serif italic text-[16px] text-ink', d.score !== null && d.score < WEAK && 'mark')}>{c.quote}</q>}
                      <p className="text-[13px] text-ink-3 mt-0.5">{c.comment}</p>
                    </li>)}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      ) : (
        <Callout tone="info" className="mb-6" title="Basic report">The Free plan shows the overall score and feedback on up to 3 answers. Dimension scores are part of Pro, and so is reassessing your gaps. Upgrades aren't available yet.</Callout>
      )}

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6 items-start">
        <Panel>
          <PanelHeader title="Feedback on your answers" />
          {report.answerFeedback.length === 0 ? <p className="p-4 text-[13px] text-ink-3">No per-answer feedback was returned.</p> : (
            <ol className="divide-y divide-line">
              {report.answerFeedback.map(f => {
                const t = turnById.get(f.turnId)
                const quotes = weakQuotes.filter(c => c.turnId === f.turnId).map(c => c.quote)
                return (
                  <li key={f.turnId} className="px-4 md:px-5 py-5">
                    {t && <TurnBookmark turnId={t.id} />}
                    {t && <div className="font-semibold text-[14.5px]">{t.question}</div>}
                    {t?.answer && (
                      <figure className="mt-3 border-l-2 border-line-2 pl-3">
                        <figcaption className="text-[12px] text-ink-3">You said</figcaption>
                        <blockquote className="mt-0.5 font-serif italic text-[16px] leading-relaxed text-ink-2 line-clamp-6">{marked(t.answer, quotes)}</blockquote>
                      </figure>
                    )}
                    <p className="mt-3 text-[14px] text-ink">{f.feedback}</p>
                  </li>
                )
              })}
            </ol>
          )}
          {weakQuotes.length > 0 && <p className="px-5 py-3 border-t border-line text-[12px] text-ink-3"><span className="mark text-ink">Highlighted</span> phrases are quoted under a dimension that scored below {WEAK}.</p>}
        </Panel>
        <Panel>
          <PanelHeader title="Missing concepts" meta={gaps.length ? `${gaps.length} found` : undefined} />
          {gaps.length === 0 ? <p className="p-4 text-[13px] text-ink-3">No missing concepts were identified in this interview.</p> : (
            <ul className="divide-y divide-line" data-testid="missing-concepts">
              {gaps.map(g => (
                <li key={g.id} className="px-4 py-3 text-[13.5px] flex items-center gap-2">
                  <span className="flex-1 min-w-0"><span className="font-medium">{g.subtopic}</span><span className="block text-[12.5px] text-ink-3">{g.subject} · {g.competency}</span></span>
                  <Badge tone={sevTone[g.severity]}>{g.severity}</Badge>{g.status === 'closed' && <Badge tone="good">closed</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}
