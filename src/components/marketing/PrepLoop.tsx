import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check, Mic, X } from 'lucide-react'
import { Meter, Sparkline } from '@/components/ui/charts'
import { jdMatch, learningTasks } from '@/data/marketing'
import { dimensions } from '@/data/report'
import { competencies } from '@/data/user'
import { cn } from '@/lib/cn'

const stages: { id: string; label: string; title: string; body: string; view: () => ReactNode }[] = [
  { id: 'resume', label: 'Resume + JD', title: 'Start from what you will be asked about', body: 'Upload a PDF, DOCX or text resume and paste the job description. You see what matches and what is missing.', view: JdView },
  { id: 'interview', label: 'Interview', title: 'Answer out loud, or type', body: 'Questions come from your projects and the job. Follow-ups are written from what you just said. Voice works best in Chrome.', view: InterviewView },
  { id: 'report', label: 'Report', title: 'Scores you can argue with', body: 'Each score comes with the answers behind it, so you can check whether it is fair.', view: ReportView },
  { id: 'gaps', label: 'Gaps', title: 'A short list, in order', body: 'Weak answers become small tasks with a time estimate: read, build or practise. Part of the planned Pro plan.', view: GapsView },
  { id: 'reassess', label: 'Reassess', title: 'Then it asks again', body: 'A short interview on the same competency shows whether the gap closed or you only read about it. Part of the planned Pro plan.', view: ReassessView },
]

export function PrepLoop() {
  const [i, setI] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const s = stages[i]
  const View = s.view

  function onKey(e: KeyboardEvent) {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const n = (i + d + stages.length) % stages.length
    setI(n)
    tabs.current[n]?.focus()
  }

  return (
    <div>
      <div role="tablist" aria-label="Preparation loop" onKeyDown={onKey}
        className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-0 sm:border-b sm:border-paper/20">
        {stages.map((t, n) => (
          <button key={t.id} ref={el => { tabs.current[n] = el }} role="tab" id={`loop-${t.id}`} aria-selected={n === i} aria-controls="loop-panel"
            tabIndex={n === i ? 0 : -1} onClick={() => setI(n)}
            className={cn('text-center sm:text-left text-[13.5px] sm:text-[15px] font-medium px-1 sm:px-0 h-9 sm:h-12 rounded-sm sm:rounded-none border sm:border-0 sm:border-b-[3px] sm:-mb-px',
              n === i ? 'bg-mark text-ink border-mark sm:bg-transparent sm:text-paper' : 'text-paper/70 border-paper/25 sm:border-transparent hover:text-paper')}>
            <span className="font-mono text-[11px] mr-2 max-sm:hidden opacity-70">{n + 1}</span>{t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="loop-panel" aria-labelledby={`loop-${s.id}`} className="mt-8 grid lg:grid-cols-[1fr_1.5fr] gap-x-14 gap-y-6 items-start">
        <div>
          <h3 className="font-display text-[22px] sm:text-[26px] leading-tight font-semibold">{s.title}</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-paper/80 max-w-md">{s.body}</p>
        </div>
        <div className="bg-surface text-ink rounded-md overflow-hidden min-h-[264px] flex flex-col"><View /></div>
      </div>
    </div>
  )
}

function Bar({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 sm:px-5 h-11 border-b border-line text-[13px]">
      <span className="font-medium truncate">{left}</span>
      <span className="text-ink-3 shrink-0">{right}</span>
    </div>
  )
}

function JdView() {
  return (
    <>
      <Bar left={jdMatch.title} right={<><span className="font-mono text-ink">{jdMatch.match}%</span> match</>} />
      <ul className="px-4 sm:px-5 py-2 grid sm:grid-cols-2 gap-x-8">
        {jdMatch.skills.map(r => (
          <li key={r.skill} className="flex items-center justify-between gap-3 py-3 border-b border-line text-[14px]">
            <span className={cn(!r.have && 'mark font-medium')}>{r.skill}</span>
            <span className={cn('inline-flex items-center gap-1 text-[12px]', r.have ? 'text-good' : 'text-bad')}>
              {r.have ? <Check size={13} strokeWidth={2} aria-hidden /> : <X size={13} strokeWidth={2} aria-hidden />}
              {r.have ? 'On resume' : 'Missing'}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-auto px-4 sm:px-5 py-3 text-[13px] text-ink-3">The two missing skills are likely questions.</p>
    </>
  )
}

function InterviewView() {
  return (
    <>
      <Bar left="Technical · question 4" right={<span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-signal" aria-hidden />Listening <span className="font-mono">09:12</span></span>} />
      <div className="px-4 sm:px-5 py-5 flex-1">
        <p className="text-[18px] sm:text-[20px] font-medium leading-snug">If the payment webhook arrives twice for one order, what happens in your system?</p>
        <p className="mt-4 font-serif italic text-[17px] leading-relaxed text-ink-2">Then the order would be marked paid twice, which is fine because it is the same status. Oh, but the SMS would go twice, so</p>
      </div>
      <div className="px-4 sm:px-5 py-3 border-t border-line flex items-center gap-2 text-[13px] text-ink-3">
        <Mic size={15} strokeWidth={1.75} aria-hidden /> Live transcript. You can type instead at any point.
      </div>
    </>
  )
}

function ReportView() {
  return (
    <>
      <Bar left="Backend SDE-1 · Technical" right="32 min · 9 questions" />
      <ul className="px-4 sm:px-5 py-2">
        {dimensions.slice(0, 5).map(d => (
          <li key={d.key} className="grid grid-cols-[1fr_70px_28px] sm:grid-cols-[190px_1fr_32px] items-center gap-3 py-2.5 border-b border-line last:border-0 text-[14px]">
            <span className="truncate">{d.name}</span>
            <Meter value={d.score} label={d.name} />
            <span className="font-mono text-right tabular">{d.score}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

function GapsView() {
  return (
    <>
      <Bar left="From your last report" right="67 minutes of work" />
      <ul className="px-4 sm:px-5">
        {learningTasks.map(t => (
          <li key={t.title} className="flex items-start gap-3 py-4 border-b border-line last:border-0 text-[14px]">
            <span className={cn('mt-0.5 size-4 rounded-xs border flex items-center justify-center shrink-0', t.done ? 'bg-ink border-ink text-paper' : 'border-line-2')}>
              {t.done && <Check size={11} strokeWidth={2.5} aria-label="Done" />}
            </span>
            <span className={cn('flex-1', t.done && 'text-ink-3 line-through')}>{t.title}</span>
            <span className="font-mono text-[12px] text-ink-3 shrink-0">{t.kind} {t.mins}m</span>
          </li>
        ))}
      </ul>
    </>
  )
}

function ReassessView() {
  const dbms = competencies.find(c => c.name === 'DBMS')!
  const first = dbms.history[0]
  return (
    <>
      <Bar left="DBMS" right={`${dbms.history.length} sessions`} />
      <div className="px-4 sm:px-5 py-6 flex flex-wrap items-end justify-between gap-6 flex-1">
        <div className="font-mono tabular text-[48px] sm:text-[60px] leading-none">
          <span className="text-ink-4">{first}</span><span className="text-ink-4 mx-3 text-[0.6em]">→</span>{dbms.score}
        </div>
        <Sparkline data={dbms.history} width={200} height={64} />
      </div>
      <p className="px-4 sm:px-5 py-3 border-t border-line text-[13.5px] text-ink-2">
        Up {dbms.score - first} points. Still {dbms.benchmark - dbms.score} short of the {dbms.benchmark} target, so it stays on the list.
      </p>
    </>
  )
}
