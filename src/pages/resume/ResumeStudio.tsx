import { useEffect, useState } from 'react'
import { Check, Download, LoaderCircle, Trash2, X } from 'lucide-react'
import { Badge, Button, EmptyState, PageHeader, Panel, PanelHeader, Tabs } from '@/components/ui/primitives'
import { FileDrop } from '@/components/resume/FileDrop'
import { Async, ErrorNote, ScoreBar, Spinner } from '@/components/app/kit'
import { api, fmtDate, type AtsResult, type Resume, type ResumeSummary } from '@/lib/api'
import { useApi } from '@/lib/useApi'
import { cn } from '@/lib/cn'

type Tab = 'ats' | 'parsed' | 'keywords'

export default function ResumeStudio() {
  const list = useApi<{ resumes: ResumeSummary[] }>('/resumes')
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const resumes = list.data?.resumes ?? []
  const current = selected ?? resumes.find(r => r.isActive)?.id ?? resumes[0]?.id ?? null

  async function act(fn: () => Promise<void>) {
    setBusy(true); setError(null)
    try { await fn() } catch (e) { setError(e) } finally { setBusy(false) }
  }
  const upload = (file: File) => act(async () => {
    const fd = new FormData()
    fd.append('file', file)
    const r = await api.upload<{ resume: Resume }>('/resumes', fd)
    await list.reload()
    setSelected(r.resume.id)
  })
  const makeActive = (id: string) => act(async () => { await api.patch(`/resumes/${id}`, { isActive: true }); await list.reload() })
  const remove = (id: string) => act(async () => {
    if (!confirm('Delete this resume version and its file?')) return
    await api.del(`/resumes/${id}`); setSelected(null); await list.reload()
  })

  return (
    <div>
      <PageHeader title="Resume Studio" description="Upload versions of your resume. Each is parsed for skills and projects and checked for ATS basics." />
      <ErrorNote error={error} className="mb-4" />
      <Async loading={list.loading} error={list.error} onRetry={list.reload}>
        <div className="grid lg:grid-cols-[300px_1fr] gap-6">
          <div className="space-y-4">
            {busy ? <Spinner label="Working…" /> : <FileDrop accept=".pdf,.docx,.txt" hint="PDF, DOCX or TXT · max 2 MB" onFile={upload} compact />}
            <Panel>
              <PanelHeader title="Versions" meta={String(resumes.length)} />
              {resumes.length === 0 ? <p className="p-4 text-[13px] text-ink-3">No resumes yet. Upload one to start.</p> : (
                <ul className="divide-y divide-line">
                  {resumes.map(r => (
                    <li key={r.id}>
                      <button onClick={() => setSelected(r.id)} className={cn('w-full text-left px-4 py-3 hover:bg-paper', current === r.id && 'bg-paper-2')}>
                        <div className="flex items-center gap-2"><span className="font-medium text-[13.5px] truncate">{r.name}</span>{r.isActive && <Badge tone="good">Active</Badge>}</div>
                        <div className="text-[12px] text-ink-3">v{r.version} · {fmtDate(r.createdAt)} · {Math.round(r.sizeBytes / 1024)} KB</div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
          {current ? <ResumeDetail id={current} busy={busy} onActivate={makeActive} onDelete={remove} />
            : <EmptyState title="Nothing to analyse yet" body="Your parsed resume, ATS checks and keyword coverage will appear here after you upload." />}
        </div>
      </Async>
    </div>
  )
}

function ResumeDetail({ id, busy, onActivate, onDelete }: { id: string; busy: boolean; onActivate: (id: string) => void; onDelete: (id: string) => void }) {
  const { data, loading, error, reload } = useApi<{ resume: Resume }>(`/resumes/${id}`)
  const [tab, setTab] = useState<Tab>('ats')
  const [ats, setAts] = useState<AtsResult | null>(null)
  const [recheck, setRecheck] = useState(false)
  useEffect(() => { setAts(null) }, [id])
  const r = data?.resume
  const a = ats ?? r?.ats

  async function rerun() {
    setRecheck(true)
    try { setAts((await api.get<{ ats: AtsResult }>(`/resumes/${id}/ats`)).ats) } finally { setRecheck(false) }
  }

  return (
    <Async loading={loading} error={error} onRetry={reload}>
      {r && a && (
        <Panel>
          <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-line">
            <div className="min-w-0 flex-1"><div className="font-medium truncate">{r.name}</div><div className="text-[12px] text-ink-3">{r.originalFilename} · {r.parsed.wordCount} words</div></div>
            {!r.isActive && <Button size="sm" onClick={() => onActivate(r.id)} disabled={busy}>Use for interviews</Button>}
            <a className="inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink px-2" href={api.url(`/resumes/${r.id}/file`)}><Download size={14} /> File</a>
            <Button size="sm" variant="ghost" onClick={() => onDelete(r.id)} disabled={busy} aria-label="Delete version"><Trash2 size={14} /></Button>
          </div>
          <div className="px-4 pt-3"><Tabs value={tab} onChange={setTab} tabs={[{ value: 'ats', label: 'ATS check' }, { value: 'parsed', label: 'Parsed' }, { value: 'keywords', label: 'Keywords' }]} /></div>
          <div className="p-4">
            {tab === 'ats' && (
              <div data-testid="ats">
                <div className="flex items-baseline gap-3"><span className="font-mono text-[28px]">{a.score}</span><span className="text-[13px] text-ink-3">/ 100 ATS score</span>
                  <Button size="sm" variant="ghost" className="ml-auto" onClick={rerun} disabled={recheck}>{recheck && <LoaderCircle size={13} className="animate-spin" />}Re-check against target role</Button></div>
                <div className="grid sm:grid-cols-4 gap-3 mt-3">
                  {Object.entries(a.breakdown).map(([k, v]) => <div key={k} className="text-[12.5px]"><div className="capitalize text-ink-3 mb-1">{k} {v.score}/{v.max}</div><ScoreBar value={v.score} max={v.max || 1} /></div>)}
                </div>
                <ul className="mt-4 divide-y divide-line border-t border-line">
                  {a.checks.map(c => (
                    <li key={c.id} className="py-2.5 flex gap-2.5 text-[13.5px]">
                      {c.passed ? <Check size={15} className="text-good mt-0.5 shrink-0" /> : <X size={15} className="text-bad mt-0.5 shrink-0" />}
                      <div><div className="font-medium">{c.label}</div><div className="text-ink-3 text-[12.5px]">{c.detail}</div></div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {tab === 'parsed' && (
              <div className="space-y-5 text-[13.5px]">
                <div className="grid sm:grid-cols-2 gap-2 text-ink-2">
                  {(['name', 'email', 'phone', 'linkedin', 'github'] as const).map(k => <div key={k}><span className="text-ink-3 capitalize">{k}: </span>{r.parsed.contact[k] ?? '—'}</div>)}
                </div>
                <div><div className="text-ink-3 mb-1.5">Sections found</div><div className="flex flex-wrap gap-1">{r.parsed.sectionOrder.map(s => <Badge key={s} tone="outline">{s}</Badge>)}</div></div>
                <div><div className="text-ink-3 mb-1.5">Skills ({r.parsed.skills.length})</div><div className="flex flex-wrap gap-1">{r.parsed.skills.map(s => <Badge key={s}>{s}</Badge>)}</div></div>
                <div><div className="text-ink-3 mb-1.5">Projects ({r.parsed.projects.length})</div>
                  {r.parsed.projects.map(p => <div key={p.title} className="mb-3"><div className="font-medium">{p.title}</div>
                    <ul className="list-disc pl-5 text-ink-2">{p.bullets.slice(0, 4).map(b => <li key={b}>{b}</li>)}</ul></div>)}
                  {!r.parsed.projects.length && <p className="text-ink-3">No projects section detected.</p>}</div>
                <div className="text-ink-3">{r.parsed.quantifiedBullets.length} of {r.parsed.bullets.length} bullets include a number.</div>
              </div>
            )}
            {tab === 'keywords' && (
              <div className="space-y-4 text-[13.5px]">
                <p className="text-ink-2">Coverage for <b>{a.keywordCoverage.role || 'your target role'}</b>: <span className="font-mono">{a.keywordCoverage.percent}%</span>. Set your target role in Settings to change this.</p>
                <div><div className="text-ink-3 mb-1.5">Present</div><div className="flex flex-wrap gap-1">{a.keywordCoverage.matched.map(s => <Badge key={s} tone="good">{s}</Badge>)}{!a.keywordCoverage.matched.length && '—'}</div></div>
                <div><div className="text-ink-3 mb-1.5">Missing</div><div className="flex flex-wrap gap-1">{a.keywordCoverage.missing.map(s => <Badge key={s} tone="bad">{s}</Badge>)}{!a.keywordCoverage.missing.length && '—'}</div></div>
              </div>
            )}
          </div>
        </Panel>
      )}
    </Async>
  )
}
