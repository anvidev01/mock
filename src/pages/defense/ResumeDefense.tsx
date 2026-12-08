import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, ChevronDown, Circle } from 'lucide-react'
import { Button, ButtonLink, Callout, EmptyState, EvidenceTag, PageHeader, Panel, Segmented, evidenceMeta } from '@/components/ui/primitives'
import { Async, ErrorNote } from '@/components/app/kit'
import { saveSetup } from '@/components/interview/shared'
import { ApiError, api, fmtDate, type ClaimStatus, type DefenseClaim, type DefenseClaims, type Interview } from '@/lib/api'
import { useApi } from '@/lib/useApi'
import { cn } from '@/lib/cn'

const order: ClaimStatus[] = ['demonstrated', 'partial', 'insufficient', 'unassessed']
const barColor: Record<ClaimStatus, string> = { demonstrated: 'bg-good', partial: 'bg-warn', insufficient: 'bg-bad', unassessed: 'hatch bg-paper-2' }
const ANGLES = ['architecture', 'contribution', 'tech choices', 'implementation', 'decisions', 'challenges', 'trade-offs', 'limitations', 'alternatives']
const MAX_SELECT = 8

function ClaimRow({ c, angles, selected, onSelect }: { c: DefenseClaim; angles: string[]; selected: boolean; onSelect: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <li className="border-t border-line first:border-t-0" data-testid="claim">
      <div className="flex items-start gap-3 px-4 py-3">
        <input type="checkbox" checked={selected} onChange={onSelect} className="mt-1 size-4 accent-ink shrink-0" aria-label={`Select claim: ${c.text}`} />
        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4">
            <p className="flex-1 text-[14px] text-ink leading-snug">{c.text}</p>
            <EvidenceTag status={c.status} className="self-start shrink-0" />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <div className="flex items-center gap-2">
              <div className="flex gap-[2px]" aria-hidden>
                {angles.map(a => <span key={a} className={cn('w-2.5 h-1.5 rounded-[1px]', c.angles.includes(a) ? 'bg-good' : 'bg-line')} />)}
              </div>
              <span className="text-[12px] text-ink-3 font-mono tabular">{c.angles.length}/{angles.length} angles</span>
            </div>
            <span className="text-[12px] text-ink-3">{c.lastAssessedAt ? `Last assessed ${fmtDate(c.lastAssessedAt)}` : 'Never asked'}</span>
            <button onClick={() => setOpen(o => !o)} aria-expanded={open} className="ml-auto inline-flex items-center gap-1 text-[12.5px] text-ink-2 hover:text-ink">
              {open ? 'Hide details' : 'Details'} <ChevronDown size={14} className={cn('transition-transform', open && 'rotate-180')} />
            </button>
          </div>
        </div>
      </div>
      {open && (
        <div className="mx-4 mb-4 sm:ml-11 grid md:grid-cols-[1.3fr_1fr] gap-5 border border-line rounded-sm bg-paper/50 p-4">
          <div className="min-w-0">
            <h4 className="text-[12px] font-medium text-ink-3 uppercase tracking-wide">Evidence</h4>
            {c.evidenceQuote
              ? <blockquote className="mt-2 border-l-2 border-line-2 pl-3 text-[13.5px] text-ink-2 italic">“{c.evidenceQuote}”</blockquote>
              : <p className="mt-2 text-[13px] text-ink-3">No verified quote yet. Quotes appear only when they match your words in a transcript exactly.</p>}
          </div>
          <div>
            <h4 className="text-[12px] font-medium text-ink-3 uppercase tracking-wide">Angles covered</h4>
            <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
              {angles.map(a => (
                <li key={a} className="flex items-center gap-1.5 text-[13px]">
                  {c.angles.includes(a)
                    ? <Check size={13} strokeWidth={2.25} className="text-good shrink-0" aria-label="covered" />
                    : <Circle size={13} strokeWidth={1.5} className="text-ink-3 shrink-0" aria-label="not covered yet" />}
                  <span className={c.angles.includes(a) ? 'text-ink' : 'text-ink-3'}>{a}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </li>
  )
}

/** Resume Defense: claims from the active resume, their evidence status, and a session targeted at chosen claims. */
export default function ResumeDefense() {
  const nav = useNavigate()
  const { data, loading, error, reload } = useApi<DefenseClaims>('/defense/claims')
  const [filter, setFilter] = useState<ClaimStatus | 'all'>('all')
  const [selected, setSelected] = useState<string[]>([])
  const [mode, setMode] = useState<'voice' | 'text'>('voice')
  const [busy, setBusy] = useState(false)
  const [startError, setStartError] = useState<unknown>(null)

  const claims = data?.claims ?? []
  const angles = data?.angles?.length ? data.angles : ANGLES
  const groups = useMemo(() => {
    const m = new Map<string, DefenseClaim[]>()
    for (const c of claims) if (filter === 'all' || c.status === filter) m.set(c.project, [...(m.get(c.project) ?? []), c])
    return [...m]
  }, [claims, filter])

  const locked = error instanceof ApiError && error.status === 402
  const toggle = (id: string) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : s.length >= MAX_SELECT ? s : [...s, id])

  async function defend() {
    setBusy(true); setStartError(null)
    try {
      const r = await api.post<{ interview: Interview }>('/defense/interviews', { claimIds: selected, mode, durationMinutes: 15 })
      saveSetup({ type: 'defense', mode, record: 'transcript' })
      nav(`/app/interviews/check?id=${r.interview.id}`)
    } catch (e) { setStartError(e); setBusy(false) }
  }

  if (locked) {
    return (
      <div className="max-w-3xl">
        <PageHeader title="Resume Defense" description="Questions aimed at each claim on your resume, to check you can back it up in an interview." />
        <Callout tone="warn" title="Resume Defense is part of Pro and Placement Pass">
          {(error as ApiError).message} Upgrades aren't available yet because payments aren't enabled, so this stays locked on the Free plan for now.
        </Callout>
        <div className="mt-4 flex gap-2">
          <ButtonLink to="/pricing" variant="secondary">See what each plan includes</ButtonLink>
          <ButtonLink to="/app/interviews/new" variant="ghost">Start a different interview</ButtonLink>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Resume Defense"
        description={data?.resume ? `Claims from ${data.resume.name} (v${data.resume.version}, your active resume). Pick claims and defend them in a short interview.` : 'Questions aimed at each claim on your resume.'} />
      <Async loading={loading} error={error} onRetry={reload}>
        {!data?.resume ? (
          <EmptyState title="No resume yet" body="Upload a resume and set it active. Claims are taken from its project and experience bullets."
            action={<ButtonLink to="/app/resume" variant="primary">Go to Resume Studio</ButtonLink>} />
        ) : claims.length === 0 ? (
          <EmptyState title="No claims found" body="We look for project and experience bullets that start with an action verb or state a number. Your active resume has none we could use."
            action={<ButtonLink to="/app/resume">Open Resume Studio</ButtonLink>} />
        ) : (
          <>
            <Panel className="p-4 mb-5">
              <div className="flex h-2 rounded-[2px] overflow-hidden bg-line" aria-hidden>
                {order.map(s => data.summary[s] > 0 && <span key={s} className={barColor[s]} style={{ width: `${(data.summary[s] / claims.length) * 100}%` }} />)}
              </div>
              <dl className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3" data-testid="defense-summary">
                {order.map(s => (
                  <div key={s}>
                    <dt className="text-[12px] text-ink-3">{evidenceMeta[s].label}</dt>
                    <dd className="text-[20px] font-mono tabular text-ink">{data.summary[s]}</dd>
                  </div>
                ))}
              </dl>
            </Panel>

            <div className="flex flex-wrap items-center gap-3 mb-3">
              <Segmented size="sm" value={filter} onChange={setFilter}
                options={[{ value: 'all', label: `All (${claims.length})` }, ...order.map(s => ({ value: s, label: evidenceMeta[s].label }))]} />
            </div>

            {groups.length === 0 ? <EmptyState title="No claims with this status" /> : (
              <div className="space-y-4 pb-28">
                {groups.map(([project, cs]) => (
                  <Panel key={project}>
                    <div className="px-4 py-2.5 border-b border-line flex items-baseline gap-2">
                      <h3 className="text-[14px] font-medium">{project}</h3>
                      <span className="text-[12px] text-ink-3">{cs[0].section === 'experience' ? 'Experience' : 'Project'} · {cs.length} claim{cs.length === 1 ? '' : 's'}</span>
                    </div>
                    <ul>{cs.map(c => <ClaimRow key={c.id} c={c} angles={angles} selected={selected.includes(c.id)} onSelect={() => toggle(c.id)} />)}</ul>
                  </Panel>
                ))}
              </div>
            )}

            <div className="fixed bottom-0 inset-x-0 lg:left-[240px] border-t border-line bg-paper/95 backdrop-blur px-6 py-3 flex flex-wrap items-center gap-3 z-20">
              <span className="text-[13px] text-ink-2">{selected.length ? `${selected.length} selected` : 'Select up to 8 claims'}</span>
              {selected.length > 0 && <button className="text-[12.5px] text-ink-3 hover:text-ink" onClick={() => setSelected([])}>Clear</button>}
              <div className="ml-auto flex items-center gap-3">
                <Segmented size="sm" value={mode} onChange={setMode} options={[{ value: 'voice', label: 'Voice' }, { value: 'text', label: 'Text' }]} />
                <Button variant="primary" disabled={!selected.length || busy} onClick={defend}>{busy ? 'Starting…' : 'Defend these claims'}</Button>
              </div>
              {startError != null && <ErrorNote error={startError} className="basis-full" />}
            </div>
          </>
        )}
      </Async>
      <p className="mt-2 text-[12px] text-ink-3">Statuses change only after a defense session's report is generated. <Link to="/app/interviews" className="underline">Past interviews</Link></p>
    </div>
  )
}
