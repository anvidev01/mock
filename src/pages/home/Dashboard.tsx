import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, LoaderCircle } from 'lucide-react'
import { Badge, ButtonLink, Panel, PanelHeader } from '@/components/ui/primitives'
import { Meter, Sparkline } from '@/components/ui/charts'
import { Async, Spinner } from '@/components/app/kit'
import { roomPath, startFirstInterview } from '@/components/interview/quickStart'
import { api, errorMessage, fmtDate, type Gap, type InterviewListItem, type InterviewState, type JDSummary, type Progress, type ResumeSummary } from '@/lib/api'
import { displayName, useAuth } from '@/lib/auth'
import { useApi } from '@/lib/useApi'
import { useUsage } from '@/lib/usage'

const sevRank = { high: 0, medium: 1, low: 2 }
const isOpen = (s: InterviewListItem['status']) => s === 'in_progress' || s === 'paused' || s === 'created'
// .mark is a half-height stroke and needs a light surface; on pine the highlight has to be solid.
const hl = 'bg-mark text-ink px-1.5 rounded-xs box-decoration-clone'
const primaryOnPine = 'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-sm bg-mark text-ink text-[15px] font-semibold hover:bg-mark-soft disabled:opacity-60'
const quietOnPine = 'inline-flex items-center h-11 text-[14px] text-white/80 underline underline-offset-4 decoration-white/30 hover:text-white hover:decoration-white'

export default function Dashboard() {
  const { user, profile } = useAuth()
  const nav = useNavigate()
  const ivs = useApi<{ interviews: InterviewListItem[] }>('/interviews')
  const usage = useUsage()
  const resumes = useApi<{ resumes: ResumeSummary[] }>('/resumes')
  const jds = useApi<{ jds: JDSummary[] }>('/jd')
  const gapsQ = useApi<{ gaps: Gap[] }>('/learning/gaps?status=open')
  const progress = useApi<Progress>('/progress')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const list = ivs.data?.interviews ?? []
  const gaps = [...(gapsQ.data?.gaps ?? [])].sort((a, b) => sevRank[a.severity] - sevRank[b.severity])
  const unfinished = list.find(i => i.status === 'in_progress' || i.status === 'paused')
  const scored = list.filter(i => i.overall !== null)
  const hasResume = (resumes.data?.resumes.length ?? 0) > 0
  const name = displayName(user, profile).split(' ')[0]

  async function go(fn: () => Promise<string>) {
    setBusy(true); setError(null)
    try { nav(await fn()) } catch (e) { setError(errorMessage(e)); setBusy(false) }
  }
  const action = (label: string, fn: () => Promise<string>) => (
    <button type="button" className={primaryOnPine} disabled={busy} onClick={() => go(fn)}>
      {busy && <LoaderCircle size={15} className="animate-spin" />}{label}<ArrowRight size={16} />
    </button>
  )
  const link = (to: string, label: string) => <Link to={to} className={primaryOnPine}>{label}<ArrowRight size={16} /></Link>

  let next: { title: ReactNode; body: ReactNode; primary: ReactNode; secondary?: ReactNode }
  if (unfinished) {
    next = {
      title: `Finish your ${unfinished.type} interview`,
      body: `Started ${fmtDate(unfinished.createdAt)} and ${unfinished.status === 'paused' ? 'paused' : 'still open'}. You pick up at the same question.`,
      primary: link(`/app/interviews/live?id=${unfinished.id}`, 'Continue interview'),
      secondary: <Link to="/app/interviews/new" className={quietOnPine}>Set up a different one</Link>,
    }
  } else if (!hasResume && !scored.length) {
    next = {
      title: <>Upload your resume so questions come from <span className={hl}>your own work</span></>,
      body: 'PDF, DOCX or text. You get an ATS check, and the interviewer can ask about the projects you list.',
      primary: link('/app/resume', 'Upload resume'),
      secondary: <button type="button" className={quietOnPine} disabled={busy} onClick={() => go(startFirstInterview)}>Skip and start a 10-minute interview</button>,
    }
  } else if (!scored.length) {
    next = {
      title: 'Take your first interview. It runs for 10 minutes.',
      body: 'Technical, easy. Answer by voice or by typing. At the end you get a score, with feedback tied to what you said.',
      primary: action('Start 10-minute interview', startFirstInterview),
      secondary: <Link to="/app/interviews/new" className={quietOnPine}>Choose type and length</Link>,
    }
  } else if (gaps.length) {
    const canReassess = usage.data?.entitlements.reassessment === true
    next = {
      title: <>Work on <span className={hl}>{gaps[0].subtopic}</span></>,
      body: `${gaps.length} open gap${gaps.length === 1 ? '' : 's'} from your reports. This one is ${gaps[0].severity} severity, in ${gaps[0].subject}.`,
      primary: canReassess
        ? action('Reassess my gaps', async () => roomPath((await api.post<InterviewState>(`/reports/${gaps[0].reportId}/reassess`)).interview))
        : link(`/app/interviews/new?focus=${encodeURIComponent(gaps[0].subtopic)}`, 'Practise this in an interview'),
      secondary: <Link to="/app/learn" className={quietOnPine}>Open learning plan</Link>,
    }
  } else {
    next = {
      title: 'Try a different kind of round',
      body: `Your last report scored ${scored[0].overall}. No open gaps right now.`,
      primary: link('/app/interviews/new', 'Set up an interview'),
      secondary: <Link to={`/app/interviews/${scored[0].id}/report`} className={quietOnPine}>Reread your last report</Link>,
    }
  }

  const ready = !ivs.loading && !resumes.loading && !gapsQ.loading
  const points = [...(progress.data?.overall ?? [])].sort((a, b) => a.date.localeCompare(b.date))
  const latest = points.at(-1)
  const delta = points.length > 1 ? latest!.score - points[points.length - 2].score : null
  const comps = Object.values(progress.data?.competencies ?? {}).filter(c => c.latest !== null).sort((a, b) => a.latest! - b.latest!)
  const steps = [
    { done: !!profile?.targetRole, to: '/app/settings/profile', label: 'Set your target role' },
    { done: hasResume, to: '/app/resume', label: 'Upload your resume' },
    { done: (jds.data?.jds.length ?? 0) > 0, to: '/app/jobs/new', label: 'Add a job description' },
    { done: scored.length > 0, to: '/app/interviews/new', label: 'Get your first report' },
  ]
  const left = usage.data && typeof usage.data.interviews.limit === 'number' ? Math.max(0, usage.data.interviews.limit - usage.data.interviews.used) : null

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-[26px] md:text-[28px] font-semibold leading-tight">Hi, {name}</h1>
        <p className="mt-1 text-[14px] text-ink-2">{profile?.targetRole ? `Preparing for ${profile.targetRole}.` : <>No target role yet. <Link to="/app/settings/profile" className="underline underline-offset-2">Set one</Link> so questions fit the job.</>}</p>
      </div>

      <section aria-label="Next step" className="bg-pine text-white rounded-lg p-6 md:p-9 mb-6 min-h-[220px]">
        {!ready ? <p className="text-white/70 text-[14px]">Working out your next step…</p> : (
          <>
            <div className="text-[13px] text-mark font-medium">Your next step</div>
            <h2 className="mt-2 text-[26px] md:text-[34px] leading-[1.25] font-semibold max-w-[26ch] text-balance">{next.title}</h2>
            <p className="mt-3 text-[15px] text-white/75 max-w-xl">{next.body}</p>
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">{next.primary}{next.secondary}</div>
            {error && <p role="alert" className="mt-3 text-[13.5px] text-mark">{error}</p>}
            {left !== null && <p className="mt-5 pt-4 border-t border-white/15 text-[12.5px] text-white/60">{left} of {usage.data!.interviews.limit} interviews left this month on {usage.data!.tier}.</p>}
          </>
        )}
      </section>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          <Panel>
            <PanelHeader title="Readiness" action={latest && <Link to="/app/progress" className="text-[13px] text-ink-3 hover:text-ink">Progress</Link>} />
            <Async loading={progress.loading} error={progress.error} onRetry={progress.reload}>
              {!latest ? (
                <div className="p-5">
                  <p className="text-[14px] text-ink-2 max-w-md">No score yet. After your first report this shows your latest score, how it moves between sessions and which skills are weakest.</p>
                  <div className="mt-4 space-y-2.5" aria-hidden>
                    {[78, 56, 66].map(w => <div key={w} className="hatch h-2 rounded-full bg-paper-2" style={{ width: `${w}%` }} />)}
                  </div>
                </div>
              ) : (
                <div className="p-5">
                  <div className="flex items-end gap-4">
                    <div className="font-mono text-[44px] leading-none tabular">{latest.score}</div>
                    <div className="text-[13px] text-ink-3 pb-1">Latest report, {latest.type}{delta !== null && <span className="block">{delta === 0 ? 'No change' : `${delta > 0 ? 'Up' : 'Down'} ${Math.abs(delta)}`} from the one before</span>}</div>
                    <Sparkline data={points.map(p => p.score)} width={140} height={40} className="ml-auto hidden sm:block" stroke="var(--color-pine)" />
                  </div>
                  {comps.length > 0 ? (
                    <ul className="mt-5 pt-4 border-t border-line space-y-3">
                      {comps.slice(0, 6).map(c => (
                        <li key={c.name} className="grid grid-cols-[1fr_36px] sm:grid-cols-[200px_1fr_36px] gap-x-3 gap-y-1 items-center text-[13.5px]">
                          <span className="truncate col-span-2 sm:col-span-1">{c.name}</span>
                          <Meter value={c.latest!} label={c.name} />
                          <span className="font-mono text-right">{c.latest}</span>
                        </li>
                      ))}
                    </ul>
                  ) : progress.data?.dimensionsLocked && <p className="mt-4 pt-4 border-t border-line text-[13px] text-ink-3">Skill-by-skill scores are part of Pro. Upgrades aren't available yet.</p>}
                </div>
              )}
            </Async>
          </Panel>

          <Panel>
            <PanelHeader title="Recent interviews" action={list.length > 0 && <Link to="/app/interviews" className="text-[13px] text-ink-3 hover:text-ink">All</Link>} />
            <Async loading={ivs.loading} error={ivs.error} onRetry={ivs.reload}>
              {list.length === 0 ? <p className="p-5 text-[14px] text-ink-2">Nothing here yet. Every session you start is listed with its score and report.</p> : (
                <ul className="divide-y divide-line">
                  {list.slice(0, 5).map(i => (
                    <li key={i.id}><Link to={!i.reportId && isOpen(i.status) ? `/app/interviews/live?id=${i.id}` : i.status === 'abandoned' ? '/app/interviews' : `/app/interviews/${i.id}/report`}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-paper text-[13.5px]">
                      <span className="flex-1 min-w-0"><span className="font-medium">{i.type}</span>{i.isReassessment && ' (reassessment)'}<span className="block text-[12.5px] text-ink-3">{fmtDate(i.createdAt)}</span></span>
                      {i.overall !== null ? <span className="font-mono text-[18px]">{i.overall}</span> : <Badge tone="outline">{i.status === 'created' ? 'not started' : i.status.replace('_', ' ')}</Badge>}
                    </Link></li>
                  ))}
                </ul>
              )}
            </Async>
          </Panel>
        </div>

        <div className="space-y-6 min-w-0">
          {ready && steps.some(s => !s.done) && (
            <Panel>
              <PanelHeader title="Setup" meta={`${steps.filter(s => s.done).length} of ${steps.length} done`} />
              <ul className="p-2">
                {steps.map(s => (
                  <li key={s.label}>
                    {s.done ? <span className="flex items-center gap-3 px-2 h-10 text-[13.5px] text-ink-3"><span className="size-5 rounded-full bg-pine text-mark flex items-center justify-center"><Check size={12} strokeWidth={3} /></span><span className="line-through decoration-line-2">{s.label}</span></span>
                      : <Link to={s.to} className="flex items-center gap-3 px-2 h-10 rounded-sm text-[13.5px] hover:bg-paper"><span className="size-5 rounded-full border border-line-2" />{s.label}<ArrowRight size={14} className="ml-auto text-ink-3" /></Link>}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel>
            <PanelHeader title="Open knowledge gaps" action={gaps.length > 0 && <Link to="/app/learn" className="text-[13px] text-ink-3 hover:text-ink">Learning plan</Link>} />
            {gapsQ.loading ? <Spinner /> : gaps.length === 0 ? (
              <div className="p-4"><p className="text-[13.5px] text-ink-3">None. Gaps are the concepts a report finds missing from your answers.</p>
                <ButtonLink to="/app/practice" className="mt-3" size="sm">Browse the question bank</ButtonLink></div>
            ) : (
              <ul className="divide-y divide-line">{gaps.slice(0, 5).map(g => (
                <li key={g.id} className="px-4 py-2.5 text-[13.5px] flex items-center gap-2">
                  <span className="flex-1 min-w-0">{g.subtopic}<span className="block text-[12.5px] text-ink-3">{g.subject}</span></span>
                  <Badge tone={g.severity === 'high' ? 'bad' : g.severity === 'medium' ? 'warn' : 'neutral'}>{g.severity}</Badge>
                </li>
              ))}</ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}
