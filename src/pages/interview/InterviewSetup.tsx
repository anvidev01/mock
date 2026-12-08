import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, LoaderCircle } from 'lucide-react'
import { Button, Callout, Hint, Input, Label, PageHeader, Panel, Segmented, Select } from '@/components/ui/primitives'
import { useUsage } from '@/lib/usage'
import { api, ApiError, errorMessage, INTERVIEW_TYPES, type Interview, type InterviewType, type JDSummary, type ResumeSummary } from '@/lib/api'
import { useApi } from '@/lib/useApi'
import { canRecogniseSpeech, roomPath } from '@/components/interview/quickStart'
import { cn } from '@/lib/cn'

type Mode = 'voice' | 'text'
type Difficulty = 'easy' | 'medium' | 'hard'

const typeInfo: Record<InterviewType, { about: string; example: string }> = {
  Technical: { about: 'CS fundamentals and your stack', example: 'What does an index cost you on a write-heavy table?' },
  'Resume Defense': { about: 'Cross-questions on what you claim', example: 'You say latency fell 40%. How did you measure it?' },
  Subject: { about: 'One subject in depth', example: 'Which anomaly does repeatable read still allow?' },
  DSA: { about: 'Approach and complexity, talked through', example: 'Find the first non-repeating character. What is the cost?' },
  'System design': { about: 'Trade-offs for a small system', example: 'How would you design a URL shortener?' },
  HR: { about: 'Fit, motivation, logistics', example: 'Why this company and not a service firm?' },
  Behavioural: { about: 'Past situations and what you did', example: 'Tell me about a deadline your team nearly missed.' },
}

export default function InterviewSetup() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const jds = useApi<{ jds: JDSummary[] }>('/jd')
  const resumes = useApi<{ resumes: ResumeSummary[] }>('/resumes')
  const usage = useUsage()

  const [type, setType] = useState<InterviewType>(() => (INTERVIEW_TYPES as readonly string[]).includes(params.get('type') ?? '') ? params.get('type') as InterviewType : 'Technical')
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [duration, setDuration] = useState(15)
  const [mode, setMode] = useState<Mode>(canRecogniseSpeech ? 'voice' : 'text')
  const [jdId, setJdId] = useState(params.get('jd') ?? '')
  const [resumeId, setResumeId] = useState('')
  const [focus, setFocus] = useState(params.get('focus') ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const maxMinutes = (usage.data?.entitlements.maxMinutes as number | undefined) ?? 20
  const defenseAllowed = usage.data?.entitlements.resumeDefense !== false
  const durations = [5, 10, 15, 20, 30, 45].filter(d => d <= maxMinutes)

  async function start() {
    setBusy(true); setError(null)
    try {
      const r = await api.post<{ interview: Interview }>('/interviews', {
        type, difficulty, durationMinutes: duration, mode, jdId: jdId || null, resumeId: resumeId || null,
        focusAreas: focus.split(',').map(s => s.trim()).filter(Boolean).slice(0, 10),
      })
      nav(roomPath(r.interview))
    } catch (e) { setError(e); setBusy(false) }
  }

  const limitHit = error instanceof ApiError && error.status === 402
  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow={<Link to="/app/interviews" className="hover:text-ink">Interviews /</Link>} title="New interview"
        description={usage.data ? `${usage.data.interviews.used} of ${usage.data.interviews.limit} interviews used this month. Sessions under ${usage.data.rules.shortSessionMinutes} minutes don't count.` : undefined} />
      {error != null && (
        <Callout tone={limitHit ? 'warn' : 'bad'} className="mb-5" title={limitHit ? 'Plan limit reached' : 'Could not start the interview'}
          action={limitHit ? <Link to="/app/settings/billing" className="text-[13px] underline underline-offset-2">See plans</Link> : undefined}>
          <span role="alert">{limitHit ? (error as ApiError).message : errorMessage(error)}</span>
        </Callout>
      )}
      <fieldset className="mb-6">
        <legend className="text-[15px] font-semibold mb-3">Pick a round</legend>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {INTERVIEW_TYPES.map((t, i) => {
            const locked = t === 'Resume Defense' && !defenseAllowed
            const on = type === t
            return (
              <button key={t} type="button" disabled={locked} onClick={() => setType(t)} aria-pressed={on}
                className={cn('relative text-left rounded-md border p-4 transition-colors disabled:cursor-not-allowed', i === 0 && 'sm:col-span-2',
                  on ? 'bg-pine border-pine text-white' : locked ? 'bg-paper-2/60 border-line' : 'bg-surface border-line hover:border-ink-3')}>
                <span className="flex items-center gap-2">
                  <span className={cn('font-semibold text-[15px]', locked && 'text-ink-3')}>{t}</span>
                  {locked && <span className="text-[11px] font-medium text-ink-3 border border-line-2 rounded-xs px-1.5">Pro</span>}
                  {on && <Check size={16} strokeWidth={2.5} className="ml-auto text-mark" />}
                </span>
                <span className={cn('block text-[13px] mt-0.5', on ? 'text-white/70' : 'text-ink-3')}>{typeInfo[t].about}</span>
                <span className={cn('block font-serif italic text-[15px] leading-snug mt-2', on ? 'text-white' : locked ? 'text-ink-3' : 'text-ink-2')}>“{typeInfo[t].example}”</span>
              </button>
            )
          })}
        </div>
      </fieldset>
      <h2 className="text-[15px] font-semibold mb-3 !font-sans !tracking-normal">Adjust if you like</h2>
      <Panel className="p-5 space-y-5">
        <div className="grid sm:grid-cols-3 gap-4">
          <div><Label>Difficulty</Label><Segmented value={difficulty} onChange={setDifficulty} options={[{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }]} /></div>
          <div><Label htmlFor="iv-dur">Length</Label>
            <Select id="iv-dur" value={duration} onChange={e => setDuration(Number(e.target.value))}>{durations.map(d => <option key={d} value={d}>{d} minutes</option>)}</Select></div>
          <div><Label>Answer by</Label><Segmented value={mode} onChange={setMode} options={[{ value: 'voice', label: 'Voice' }, { value: 'text', label: 'Text' }]} /></div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div><Label htmlFor="iv-jd">Job description</Label>
            <Select id="iv-jd" value={jdId} onChange={e => setJdId(e.target.value)}>
              <option value="">None</option>{(jds.data?.jds ?? []).map(j => <option key={j.id} value={j.id}>{j.title || j.parsed.role || 'Untitled'}</option>)}
            </Select>
            <Hint>{jds.data?.jds.length ? 'Questions lean towards its required skills.' : <>No JDs yet. <Link to="/app/jobs/new" className="underline">Add one</Link>.</>}</Hint></div>
          <div><Label htmlFor="iv-resume">Resume</Label>
            <Select id="iv-resume" value={resumeId} onChange={e => setResumeId(e.target.value)}>
              <option value="">{resumes.data?.resumes.length ? 'Active resume' : 'None'}</option>
              {(resumes.data?.resumes ?? []).map(r => <option key={r.id} value={r.id}>{r.name} (v{r.version})</option>)}
            </Select></div>
        </div>
        <div><Label htmlFor="iv-focus">Focus areas (optional)</Label>
          <Input id="iv-focus" className="h-10" placeholder="e.g. SQL joins, REST APIs, OOP" value={focus} onChange={e => setFocus(e.target.value)} />
          <Hint>Comma separated. Open knowledge gaps from earlier reports are added automatically.</Hint></div>
      </Panel>
      <div className="sticky bottom-16 lg:bottom-0 z-20 -mx-4 md:mx-0 mt-4 px-4 py-3 md:py-4 bg-paper border-t border-line flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold truncate">{type} · {duration} min · {difficulty}</div>
          <div className="text-[12.5px] text-ink-3">{mode === 'voice' ? 'Voice uses Chrome speech recognition. Mic check comes next.' : 'You will type your answers.'}</div>
        </div>
        <Button variant="primary" size="lg" onClick={start} disabled={busy}>{busy && <LoaderCircle size={15} className="animate-spin" />}Start interview</Button>
      </div>
    </div>
  )
}
