import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { LoaderCircle, Trash2 } from 'lucide-react'
import { Badge, Button, ButtonLink, EmptyState, PageHeader, Panel, PanelHeader, Select } from '@/components/ui/primitives'
import { Async, ErrorNote, ScoreBar } from '@/components/app/kit'
import { api, fmtDate, type JD, type JDMatch, type MatchItem, type ResumeSummary } from '@/lib/api'
import { useApi } from '@/lib/useApi'

const statusTone = { matched: 'good', partial: 'warn', missing: 'bad' } as const

export default function JobDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const jd = useApi<{ jd: JD; matches: JDMatch[] }>(`/jd/${id}`)
  const resumes = useApi<{ resumes: ResumeSummary[] }>('/resumes')
  const [resumeId, setResumeId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const list = resumes.data?.resumes ?? []
  const chosen = resumeId || list.find(r => r.isActive)?.id || list[0]?.id || ''
  const match = jd.data?.matches[0]

  async function runMatch() {
    setBusy(true); setError(null)
    try { await api.post(`/jd/${id}/match`, { resumeId: chosen }); await jd.reload() } catch (e) { setError(e) } finally { setBusy(false) }
  }
  async function remove() {
    if (!confirm('Delete this job description?')) return
    try { await api.del(`/jd/${id}`); nav('/app/jobs') } catch (e) { setError(e) }
  }

  return (
    <Async loading={jd.loading} error={jd.error} onRetry={jd.reload}>
      {jd.data && (() => {
        const p = jd.data.jd.parsed
        return (
          <div>
            <PageHeader eyebrow={<Link to="/app/jobs" className="hover:text-ink">Job descriptions /</Link>}
              title={jd.data.jd.title || p.role || 'Untitled role'}
              description={`${p.experience ? p.experience.text + ' · ' : ''}added ${fmtDate(jd.data.jd.createdAt)}`}
              actions={<>
                <ButtonLink to={`/app/interviews/new?jd=${id}`} variant="primary">Practise for this role</ButtonLink>
                <Button variant="ghost" onClick={remove} aria-label="Delete"><Trash2 size={15} /></Button>
              </>} />
            <ErrorNote error={error} className="mb-4" />
            <div className="grid lg:grid-cols-[1fr_320px] gap-6">
              <div className="space-y-6">
                <Panel>
                  <PanelHeader title="Resume match" meta={match ? `run ${fmtDate(match.createdAt)}` : undefined} />
                  <div className="p-4">
                    {list.length === 0 && !resumes.loading ? (
                      <EmptyState title="No resume to match against" body="Upload a resume first." action={<ButtonLink to="/app/resume">Go to Resume Studio</ButtonLink>} />
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 mb-4">
                        <Select value={chosen} onChange={e => setResumeId(e.target.value)} className="h-9 w-auto" aria-label="Resume">
                          {list.map(r => <option key={r.id} value={r.id}>{r.name} (v{r.version})</option>)}
                        </Select>
                        <Button onClick={runMatch} disabled={busy || !chosen}>{busy && <LoaderCircle size={14} className="animate-spin" />}{match ? 'Run again' : 'Match my resume'}</Button>
                      </div>
                    )}
                    {match ? <MatchView m={match} /> : list.length > 0 && <p className="text-[13px] text-ink-3">No match run yet.</p>}
                  </div>
                </Panel>
              </div>
              <Panel>
                <PanelHeader title="Extracted requirements" />
                <div className="p-4 space-y-4 text-[13px]">
                  <SkillList label="Required" skills={p.required} />
                  <SkillList label="Preferred" skills={p.preferred} />
                  {!p.required.length && !p.preferred.length && <p className="text-ink-3">No known skills were found in this text.</p>}
                </div>
              </Panel>
            </div>
          </div>
        )
      })()}
    </Async>
  )
}

function SkillList({ label, skills }: { label: string; skills: string[] }) {
  if (!skills.length) return null
  return <div><div className="text-ink-3 mb-1.5">{label}</div><div className="flex flex-wrap gap-1">{skills.map(s => <Badge key={s} tone="outline">{s}</Badge>)}</div></div>
}

function MatchView({ m }: { m: JDMatch }) {
  const groups: MatchItem['status'][] = ['missing', 'partial', 'matched']
  return (
    <div data-testid="jd-match">
      <div className="flex items-baseline gap-3"><span className="font-mono text-[28px]">{m.matchPercent}%</span><span className="text-[13px] text-ink-3">
        {m.result.summary.matched} matched · {m.result.summary.partial} partial · {m.result.summary.missing} missing</span></div>
      <div className="mt-2"><ScoreBar value={m.matchPercent} /></div>
      <ul className="mt-4 divide-y divide-line border-t border-line">
        {groups.flatMap(g => m.result.items.filter(i => i.status === g)).map(i => (
          <li key={i.skill + i.importance} className="py-2.5 text-[13.5px]">
            <div className="flex items-center gap-2"><span className="font-medium">{i.skill}</span>
              <Badge tone={statusTone[i.status]}>{i.status}</Badge><span className="text-[12px] text-ink-3">{i.importance}{i.via ? ` · via ${i.via}` : ''}</span></div>
            {i.evidence[0] && <div className="mt-1 text-[12.5px] text-ink-3 truncate">“{i.evidence[0]}”</div>}
          </li>
        ))}
      </ul>
    </div>
  )
}
