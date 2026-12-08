import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ChevronDown, Download, Flag, Link2, ThumbsDown, ThumbsUp } from 'lucide-react'
import { Badge, Button, ButtonLink, EmptyState, Panel, Textarea } from '@/components/ui/primitives'
import { Meter, scoreTone } from '@/components/ui/charts'
import { dimensions, missingConcepts, nextSteps, notAssessed, questions, report, reportsById, speech, strengths, weaknesses, type BasicReport, type Quote, type QuestionResult } from '@/data/report'
import { sessions } from '@/data/interviews'
import { DisputeDialog, ShareDialog, type DisputeTarget } from '@/components/report/ReportDialogs'
import { cn } from '@/lib/cn'

const sections = [
  { id: 'summary', label: 'Summary' },
  { id: 'dimensions', label: 'Dimension scores' },
  { id: 'evidence', label: 'Strengths and gaps' },
  { id: 'missing', label: 'Missing concepts' },
  { id: 'questions', label: 'Question by question' },
  { id: 'speech', label: 'Speech' },
  { id: 'next', label: 'What to do next' },
  { id: 'rate', label: 'Rate this report' },
]

const toneText = { good: 'text-good', warn: 'text-warn', bad: 'text-bad' }
function Num({ v, className }: { v: number; className?: string }) {
  return <span className={cn('font-mono tabular', toneText[scoreTone(v)], className)}>{v}</span>
}

function useActiveSection() {
  const [active, setActive] = useState('summary')
  useEffect(() => {
    const els = sections.map(s => document.getElementById(s.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(entries => {
      const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (vis[0]) setActive(vis[0].target.id)
    }, { rootMargin: '-80px 0px -60% 0px' })
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
  return active
}

function Section({ id, title, meta, children, className }: { id: string; title: string; meta?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn('scroll-mt-24 lg:scroll-mt-20', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-3">
        <h2 className="text-[16px] font-semibold">{title}</h2>
        {meta && <div className="text-[13px] text-ink-3">{meta}</div>}
      </div>
      {children}
    </section>
  )
}

function QuoteBlock({ q, onJump }: { q: Quote; onJump: (n: number) => void }) {
  return (
    <li className="py-3.5">
      <div className="text-[14px] text-ink">{q.point}</div>
      <blockquote className="mt-2 border-l-2 border-line-2 pl-3 text-[13.5px] text-ink-2 leading-relaxed">
        “{q.text}”
      </blockquote>
      <button onClick={() => onJump(q.q)} className="mt-1.5 font-mono text-[12px] text-ink-3 hover:text-ink underline-offset-2 hover:underline">
        Q{q.q} · {q.at}
      </button>
    </li>
  )
}

function QuestionRow({ q, open, onToggle, onDispute, disputed }: {
  q: QuestionResult; open: boolean; onToggle: () => void; onDispute?: () => void; disputed: boolean
}) {
  return (
    <li id={`q${q.n}`} className="scroll-mt-24">
      <button onClick={onToggle} aria-expanded={open} aria-controls={`q${q.n}-body`}
        className="w-full text-left flex items-start gap-3 md:gap-4 px-4 py-3.5 hover:bg-paper">
        <span className="font-mono text-[12px] text-ink-3 w-6 pt-0.5 shrink-0">Q{q.n}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] text-ink leading-snug">{q.question}</span>
          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-3">
            <span>{q.topic}</span>
            {q.origin === 'follow-up' && <Badge tone="outline">Follow-up</Badge>}
            <span className="font-mono">{q.at} · {q.duration}</span>
            {disputed && <Badge tone="info">Disputed · in review</Badge>}
          </span>
        </span>
        <Num v={q.score} className="text-[18px] pt-0.5" />
        <ChevronDown size={16} className={cn('mt-1 text-ink-3 shrink-0 transition-transform print:hidden', open && 'rotate-180')} />
      </button>
      {open && (
        <div id={`q${q.n}-body`} className="px-4 pb-5 md:pl-14 space-y-4 text-[13.5px]">
          <div>
            <div className="eyebrow mb-1">Why this was asked</div>
            <p className="text-ink-2">{q.why}</p>
          </div>
          <div>
            <div className="eyebrow mb-1">Your answer · transcribed</div>
            <p className="bg-paper border border-line rounded-sm px-3.5 py-3 text-ink-2 leading-relaxed">{q.answer}</p>
          </div>
          <div className="[&>*]:min-w-0 grid gap-4 md:grid-cols-[1fr_1.2fr]">
            <div>
              <div className="eyebrow mb-1">A strong answer includes</div>
              <ul className="space-y-1 text-ink-2">
                {q.strong.map(s => <li key={s} className="flex gap-2"><span className="text-ink-3 select-none">–</span><span>{s}</span></li>)}
              </ul>
            </div>
            <div>
              <div className="eyebrow mb-1">Feedback</div>
              <p className="text-ink">{q.feedback}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
            {q.learnLink && (
              <Link to={q.learnLink.to} className="inline-flex items-center gap-1 text-ink underline underline-offset-4 decoration-line-2 hover:decoration-ink">
                Study: {q.learnLink.label} <ArrowRight size={13} />
              </Link>
            )}
            {onDispute && (
              <button onClick={onDispute} className="inline-flex items-center gap-1 text-ink-3 hover:text-ink">
                <Flag size={13} strokeWidth={1.75} /> Dispute this score
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  )
}

function RateReport() {
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const [comment, setComment] = useState('')
  const [sent, setSent] = useState(false)
  if (sent) {
    return (
      <Panel className="p-4 text-[14px]">
        <div className="font-medium">Thanks, noted.</div>
        <p className="text-ink-3 text-[13px] mt-1">
          You rated this report {vote === 'up' ? 'useful' : 'not useful'}{comment ? ' and left a comment' : ''}. We read every down-vote when tuning the rubric.
        </p>
        <button className="mt-2 text-[13px] text-ink-3 hover:text-ink underline underline-offset-2" onClick={() => { setSent(false) }}>Edit</button>
      </Panel>
    )
  }
  return (
    <Panel className="p-4">
      <div className="text-[14px]">Was this report accurate and useful?</div>
      <div className="mt-3 flex gap-2" role="group" aria-label="Rate this report">
        <Button size="sm" variant={vote === 'up' ? 'primary' : 'secondary'} aria-pressed={vote === 'up'} onClick={() => setVote('up')}>
          <ThumbsUp size={14} strokeWidth={1.75} /> Useful
        </Button>
        <Button size="sm" variant={vote === 'down' ? 'primary' : 'secondary'} aria-pressed={vote === 'down'} onClick={() => setVote('down')}>
          <ThumbsDown size={14} strokeWidth={1.75} /> Not useful
        </Button>
      </div>
      {vote && (
        <div className="mt-3">
          <label htmlFor="rate-comment" className="block text-[13px] text-ink-2 mb-1.5">
            {vote === 'down' ? 'What was wrong or missing? (optional)' : 'Anything we should keep doing? (optional)'}
          </label>
          <Textarea id="rate-comment" value={comment} onChange={e => setComment(e.target.value)} className="min-h-20"
            placeholder={vote === 'down' ? 'e.g. Q8 feedback repeats Q6, the timestamps were off by a few seconds' : ''} />
          <Button size="sm" variant="primary" className="mt-2" onClick={() => setSent(true)}>Send</Button>
        </div>
      )}
    </Panel>
  )
}

/** /app/report/:id looks the report up by session id; /sample-report (no id) renders s-1107 read-only. */
export default function Report() {
  const { id } = useParams()
  if (!id || id === report.id) return <FullReport sample={!id} />
  const basic = reportsById[id]
  if (basic) return <ShortReport r={basic} />
  const session = sessions.find(x => x.id === id)
  return (
    <div>
      <BackLink />
      <EmptyState className="mt-6"
        title={session?.status === 'generating' ? 'This report is still being written' : session ? 'No report for this session' : 'Report not found'}
        body={session?.status === 'generating'
          ? `${session.title} ended at ${session.time}. Reports usually take a few minutes; this page will have it when it is ready.`
          : session?.status === 'interrupted'
            ? `${session.title} stopped early (${session.duration}), so there was not enough to score.`
            : session ? `${session.title} on ${session.date} was scored before detailed reports were kept.` : `There is no session with the id ${id}.`}
        action={<ButtonLink to="/app/interviews" size="sm">All interviews</ButtonLink>} />
    </div>
  )
}

function BackLink() {
  return (
    <Link to="/app/interviews" className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink print:hidden">
      <ArrowLeft size={14} /> Interviews
    </Link>
  )
}

function ShortReport({ r }: { r: BasicReport }) {
  return (
    <div className="max-w-[760px]">
      <BackLink />
      <div className="mt-4 eyebrow">Report · {r.id} · {r.date} · {r.startedAt}</div>
      <h1 className="mt-1.5 text-[24px] font-semibold leading-tight">{r.title}</h1>
      <div className="mt-1 text-[13px] text-ink-3">{r.duration} · {r.questionsAsked} questions</div>
      <div className="mt-6 grid gap-6 md:grid-cols-[auto_1fr] md:gap-10 items-start">
        <div className="font-mono tabular leading-none"><span className={cn('text-[56px]', toneText[scoreTone(r.score)])}>{r.score}</span><span className="text-ink-3 text-[20px] ml-1">/100</span></div>
        <p className="font-serif text-[19px] leading-[1.55] text-ink">{r.summary}</p>
      </div>
      <Panel className="mt-8">
        <ul className="divide-y divide-line">
          {r.dims.map(d => (
            <li key={d.name} className="px-4 py-3 grid grid-cols-[1fr_auto] md:grid-cols-[200px_1fr_32px] items-center gap-x-4">
              <div className="text-[14px] font-medium">{d.name}</div>
              <div className="hidden md:block"><Meter value={d.score} height={5} label={`${d.name} ${d.score}`} /></div>
              <Num v={d.score} className="text-[15px] text-right" />
            </li>
          ))}
        </ul>
      </Panel>
      <p className="mt-3 text-[12.5px] text-ink-3">Question-by-question feedback is kept for 30 days and has expired for this session.</p>
    </div>
  )
}

function FullReport({ sample }: { sample: boolean }) {
  const id = report.id
  const active = useActiveSection()
  const [openQs, setOpenQs] = useState<Set<number>>(() => new Set([4]))
  const [share, setShare] = useState(false)
  const [dispute, setDispute] = useState<{ open: boolean; target: DisputeTarget }>({ open: false, target: 'dim:correctness' })
  const [disputed, setDisputed] = useState<Record<string, string>>({})
  const [toast, setToast] = useState<string | null>(null)

  const toggleQ = (n: number) => setOpenQs(s => { const x = new Set(s); x.has(n) ? x.delete(n) : x.add(n); return x })
  const jumpTo = (n: number) => {
    setOpenQs(s => new Set(s).add(n))
    requestAnimationFrame(() => document.getElementById(`q${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const { hash } = useLocation()
  useEffect(() => {
    const m = /^#q(\d)$/.exec(hash)
    if (m) setTimeout(() => jumpTo(Number(m[1])), 50)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash])
  const allOpen = openQs.size === questions.length
  const openDispute = (target: DisputeTarget) => setDispute({ open: true, target })
  const submitDispute = (target: DisputeTarget, reason: string) => {
    setDisputed(d => ({ ...d, [target]: reason }))
    setDispute(d => ({ ...d, open: false }))
    setToast('Dispute sent. A reviewer will re-check it against the transcript.')
    setTimeout(() => setToast(null), 4000)
  }
  const avgFollow = Math.round(questions.filter(q => q.origin === 'follow-up').reduce((a, q) => a + q.score, 0) / questions.filter(q => q.origin === 'follow-up').length)
  const avgPlanned = Math.round(questions.filter(q => q.origin === 'planned').reduce((a, q) => a + q.score, 0) / questions.filter(q => q.origin === 'planned').length)

  return (
    <div className="print:text-[12px]">
      {sample ? (
        <div className="rounded-sm border border-line bg-paper-2 px-4 py-3 text-[13.5px] text-ink-2 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <span>Sample report from a 32-minute Technical interview. Sign up to get one for your own answers.</span>
          <ButtonLink to="/signup" size="sm" variant="primary">Start free</ButtonLink>
        </div>
      ) : <BackLink />}

      {/* Mobile section nav */}
      <nav aria-label="Report sections" className="lg:hidden sticky top-14 z-20 -mx-4 md:-mx-8 mt-3 px-4 md:px-8 bg-paper/95 border-b border-line overflow-x-auto scroll-thin print:hidden">
        <div className="flex gap-4 h-10 items-stretch">
          {sections.filter(x => !sample || x.id !== 'rate').map(s => (
            <a key={s.id} href={`#${s.id}`} className={cn('whitespace-nowrap text-[13px] flex items-center border-b-2 -mb-px',
              active === s.id ? 'border-ink text-ink' : 'border-transparent text-ink-3')}>{s.label}</a>
          ))}
        </div>
      </nav>

      <div className="mt-4 grid lg:grid-cols-[176px_1fr] gap-8 xl:gap-12">
        {/* Desktop sticky nav */}
        <nav aria-label="Report sections" className="hidden lg:block print:hidden">
          <div className="sticky top-20">
            <div className="eyebrow mb-2">On this page</div>
            <ul className="space-y-px border-l border-line">
              {sections.filter(x => !sample || x.id !== 'rate').map(s => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className={cn('block -ml-px pl-3 py-1 text-[13px] border-l',
                    active === s.id ? 'border-ink text-ink font-medium' : 'border-transparent text-ink-3 hover:text-ink')}>{s.label}</a>
                </li>
              ))}
            </ul>
            <div className={cn('mt-6 space-y-1.5', sample && 'hidden')}>
              <Button size="sm" variant="secondary" className="w-full justify-start" onClick={() => window.print()}><Download size={14} /> Download PDF</Button>
              <Button size="sm" variant="secondary" className="w-full justify-start" onClick={() => setShare(true)}><Link2 size={14} /> Share with mentor</Button>
              <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => openDispute('dim:correctness')}><Flag size={14} /> Dispute a score</Button>
            </div>
          </div>
        </nav>

        <article className="min-w-0 space-y-12 max-w-[860px]">
          {/* Summary */}
          <section id="summary" className="scroll-mt-24">
            <div className="eyebrow">Report · {id} · {report.date} · {report.startedAt}</div>
            <h1 className="mt-1.5 text-[24px] font-semibold leading-tight">{report.title}</h1>
            <div className="mt-1 text-[13px] text-ink-3">{report.duration} · {report.questionsAsked} questions · {report.mode} · based on {report.basedOn}</div>

            <div className="[&>*]:min-w-0 mt-6 grid gap-6 md:grid-cols-[auto_1fr] md:gap-10 items-start">
              <div>
                <div className="font-mono tabular leading-none"><span className={cn('text-[56px]', toneText[scoreTone(report.score)])}>{report.score}</span><span className="text-ink-3 text-[20px] ml-1">/100</span></div>
                <div className="mt-3 space-y-1 text-[12.5px] text-ink-3">
                  <div>SDE-1 bar <span className="font-mono text-ink">{report.benchmark}</span></div>
                  <div title={report.previousLabel}>Previous Technical <span className="font-mono text-ink">{report.previousScore}</span> <span className="font-mono text-good">+{report.score - report.previousScore}</span></div>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 text-[15px] font-medium">
                  <span className="size-2 rounded-full bg-warn shrink-0" aria-hidden />{report.verdict}
                </div>
                <p className="mt-3 font-serif text-[19px] leading-[1.55] text-ink">{report.summary}</p>
                <div className="mt-3 text-[12px] text-ink-3">{report.evaluator}</div>
              </div>
            </div>

            <div className={cn('mt-6 flex flex-wrap gap-2 lg:hidden print:hidden', sample && 'hidden')}>
              <Button size="sm" onClick={() => window.print()}><Download size={14} /> Download PDF</Button>
              <Button size="sm" onClick={() => setShare(true)}><Link2 size={14} /> Share with mentor</Button>
              <Button size="sm" variant="ghost" onClick={() => openDispute('dim:correctness')}><Flag size={14} /> Dispute a score</Button>
            </div>
          </section>

          {/* Dimensions */}
          <Section id="dimensions" title="Dimension scores" meta={`${dimensions.length} of 11 assessed · tick marks the SDE-1 bar of ${report.benchmark}`}>
            <Panel>
              <ul className="divide-y divide-line">
                {dimensions.map(d => {
                  const key = `dim:${d.key}`
                  return (
                    <li key={d.key} className="px-4 py-3">
                      <div className="grid grid-cols-[1fr_auto] md:grid-cols-[200px_1fr_32px] items-center gap-x-4">
                        <div className="text-[14px] font-medium">{d.name}</div>
                        <div className="hidden md:block"><Meter value={d.score} target={report.benchmark} height={5} label={`${d.name} ${d.score}`} /></div>
                        <Num v={d.score} className="text-[15px] text-right" />
                      </div>
                      <div className="mt-1 md:pl-[216px] text-[13px] text-ink-2">
                        {d.note} <span className="font-mono text-[11.5px] text-ink-3 ml-1 whitespace-nowrap">{d.basis}</span>
                        {disputed[key]
                          ? <Badge tone="info" className="ml-2">Disputed · in review</Badge>
                          : !sample && <button onClick={() => openDispute(key)} className="ml-2 text-[12px] text-ink-3 hover:text-ink underline-offset-2 hover:underline print:hidden">Dispute</button>}
                      </div>
                    </li>
                  )
                })}
              </ul>
              {notAssessed.length > 0 && (
                <div className="px-4 py-3 border-t border-line text-[13px] text-ink-3">{notAssessed.join(', ')}: not assessed in a Technical interview.</div>
              )}
            </Panel>
          </Section>

          {/* Strengths & weaknesses */}
          <Section id="evidence" title="Strengths and gaps" meta="each backed by what you said">
            <div className="grid gap-4 md:grid-cols-2">
              <Panel className="px-4 pt-3">
                <div className="flex items-center gap-2 text-[13px] font-medium text-good"><span className="size-1.5 rounded-full bg-good" />What held up</div>
                <ul className="divide-y divide-line">{strengths.map(q => <QuoteBlock key={q.at} q={q} onJump={jumpTo} />)}</ul>
              </Panel>
              <Panel className="px-4 pt-3">
                <div className="flex items-center gap-2 text-[13px] font-medium text-bad"><span className="size-1.5 rounded-full bg-bad" />What cost you points</div>
                <ul className="divide-y divide-line">{weaknesses.map(q => <QuoteBlock key={q.at} q={q} onJump={jumpTo} />)}</ul>
              </Panel>
            </div>
          </Section>

          {/* Missing concepts */}
          <Section id="missing" title="Missing concepts" meta="expected in a strong answer, not mentioned by you">
            <dl className="border-t border-line">
              {missingConcepts.map(m => (
                <div key={m.term} className="grid md:grid-cols-[230px_1fr] gap-x-6 gap-y-1 py-3 border-b border-line">
                  <dt className="text-[14px] font-medium">{m.term} <span className="font-mono text-[12px] text-ink-3 font-normal ml-1">{m.where}</span></dt>
                  <dd className="text-[13.5px] text-ink-2">
                    {m.detail}{' '}
                    <Link to={`/app/learn/${m.topic}`} className="text-ink-3 hover:text-ink underline underline-offset-2 decoration-line-2 whitespace-nowrap print:hidden">In your plan</Link>
                  </dd>
                </div>
              ))}
            </dl>
          </Section>

          {/* Questions */}
          <Section id="questions" title="Question by question"
            meta={<span>Planned avg <span className="font-mono">{avgPlanned}</span> · follow-ups avg <span className="font-mono">{avgFollow}</span> · <button className="underline underline-offset-2 hover:text-ink print:hidden" onClick={() => setOpenQs(allOpen ? new Set() : new Set(questions.map(q => q.n)))}>{allOpen ? 'Collapse all' : 'Expand all'}</button></span>}>
            <p className="text-[13.5px] text-ink-2 mb-3 max-w-[70ch]">
              Four of the nine questions were follow-ups generated from your earlier answers, all in a row from Q4 to Q7. Your scores drop there; that is where the interviewer was testing depth.
            </p>
            <Panel>
              <ul className="divide-y divide-line">
                {questions.map(q => (
                  <QuestionRow key={q.n} q={q} open={openQs.has(q.n)} onToggle={() => toggleQ(q.n)} onDispute={sample ? undefined : () => openDispute(`q:${q.n}`)} disputed={!!disputed[`q:${q.n}`]} />
                ))}
              </ul>
            </Panel>
          </Section>

          {/* Speech */}
          <Section id="speech" title="Speech" meta="from the audio; not part of the score">
            <Panel className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-line">
              <div className="p-4 space-y-5">
                <div>
                  <div className="text-[12.5px] text-ink-3">Pace</div>
                  <div className="mt-1 font-mono text-[22px] leading-none tabular">{speech.wpm} <span className="text-[13px] text-ink-3">wpm</span></div>
                  <div className="relative mt-3 h-1.5 bg-paper-2 rounded-full">
                    <div className="absolute inset-y-0 bg-good-soft border-x border-good/40" style={{ left: `${(speech.wpmRange[0] - 90) / 1.1}%`, width: `${(speech.wpmRange[1] - speech.wpmRange[0]) / 1.1}%` }} />
                    <div className="absolute -top-1 -bottom-1 w-0.5 bg-ink" style={{ left: `${(speech.wpm - 90) / 1.1}%` }} />
                  </div>
                  <div className="mt-1.5 flex justify-between font-mono text-[11px] text-ink-3"><span>90</span><span>comfortable {speech.wpmRange[0]}–{speech.wpmRange[1]}</span><span>200</span></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-[12.5px] text-ink-3">Longest pause</div>
                    <div className="mt-1 font-mono text-[22px] leading-none tabular">{speech.longestPause}</div>
                    <div className="mt-1.5 text-[12px] text-ink-3">{speech.longestPauseAt}</div>
                  </div>
                  <div>
                    <div className="text-[12.5px] text-ink-3">You talked</div>
                    <div className="mt-1 font-mono text-[22px] leading-none tabular">{speech.talkRatio}%</div>
                    <div className="mt-2 flex h-1.5 rounded-full overflow-hidden bg-paper-2" aria-hidden>
                      <div className="bg-ink" style={{ width: `${speech.talkRatio}%` }} />
                    </div>
                    <div className="mt-1.5 text-[12px] text-ink-3">interviewer {100 - speech.talkRatio}%</div>
                  </div>
                </div>
              </div>
              <div className="p-4">
                <div className="text-[12.5px] text-ink-3">Filler words</div>
                <div className="mt-1 font-mono text-[22px] leading-none tabular">{speech.fillers} <span className="text-[13px] text-ink-3">· {speech.fillersPerMin}/min</span></div>
                <ul className="mt-4 space-y-2">
                  {speech.fillerBreakdown.map(f => (
                    <li key={f.word} className="grid grid-cols-[1fr_auto] gap-x-3 items-center text-[13px]">
                      <span className="text-ink-2">{f.word}</span>
                      <span className="font-mono text-ink-3 tabular">{f.count}</span>
                      <div className="col-span-2 h-1 bg-paper-2 rounded-full mt-1"><div className="h-full bg-ink-3 rounded-full" style={{ width: `${(f.count / speech.fillerBreakdown[0].count) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-[12.5px] text-ink-3">Most fillers came in {speech.fillerPeak}, the questions you were least sure of. A two-second pause reads better than "basically".</p>
              </div>
            </Panel>
          </Section>

          {/* Next */}
          <Section id="next" title="What to do next" meta={<Link to="/app/learn" className="hover:text-ink underline underline-offset-2">Open learning plan</Link>}>
            <ol className="border-t border-line">
              {nextSteps.map((s, i) => (
                <li key={s.title} className="border-b border-line">
                  <Link to={s.to} className="grid grid-cols-[24px_1fr_auto] gap-x-3 py-3.5 hover:bg-surface -mx-2 px-2 rounded-xs">
                    <span className="font-mono text-[12px] text-ink-3 pt-0.5">{i + 1}</span>
                    <span>
                      <span className="block text-[14px] font-medium">{s.title}</span>
                      <span className="block text-[13px] text-ink-2 mt-0.5">{s.detail}</span>
                    </span>
                    <span className="text-right font-mono text-[12px] text-ink-3 whitespace-nowrap">{s.due}<br /><span className="text-ink-3">{s.time}</span></span>
                  </Link>
                </li>
              ))}
            </ol>
          </Section>

          <Section id="rate" title="Rate this report" className={cn('print:hidden', sample && 'hidden')}>
            <div className="[&>*]:min-w-0 grid gap-4 md:grid-cols-[1.3fr_1fr]">
              <RateReport />
              <div className="text-[13px] text-ink-2 md:pt-4">
                Think a score is wrong? <button onClick={() => openDispute('q:4')} className="text-ink underline underline-offset-2 decoration-line-2 hover:decoration-ink">Dispute a score</button> and a reviewer will re-check it against the transcript.
                {Object.keys(disputed).length > 0 && <div className="mt-2 text-ink-3">{Object.keys(disputed).length} in review.</div>}
              </div>
            </div>
          </Section>
        </article>
      </div>

      <ShareDialog open={share} onClose={() => setShare(false)} reportId={id} />
      <DisputeDialog open={dispute.open} initial={dispute.target} onClose={() => setDispute(d => ({ ...d, open: false }))} onSubmit={submitDispute} />
      {toast && (
        <div role="status" className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-ink text-paper text-[13px] px-3.5 py-2 rounded-sm">{toast}</div>
      )}
    </div>
  )
}
