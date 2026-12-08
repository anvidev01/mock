import { Link } from 'react-router-dom'
import { ButtonLink, EmptyState, PageHeader, Panel, PanelHeader } from '@/components/ui/primitives'
import { Async, ScoreBar } from '@/components/app/kit'
import { fmtDate, type Progress as P } from '@/lib/api'
import { useApi } from '@/lib/useApi'

export default function Progress() {
  const { data, loading, error, reload } = useApi<P>('/progress')
  const comps = Object.entries(data?.competencies ?? {})
  return (
    <div>
      <PageHeader title="Progress" description="Scores over time, from your reports only. Dimensions without verified evidence are not counted." />
      <Async loading={loading} error={error} onRetry={reload}>
        {!data?.overall.length ? <EmptyState title="No reports yet" body="Progress appears after your first evaluated interview." action={<ButtonLink to="/app/interviews/new" variant="primary">Start an interview</ButtonLink>} /> : (
          <div className="space-y-6">
            <Panel>
              <PanelHeader title="Overall score by interview" />
              <div className="p-4 flex items-end gap-2 h-44" role="img" aria-label="Overall scores over time">
                {data.overall.map(o => (
                  <Link key={o.reportId} to="/app/interviews" title={`${o.type} · ${fmtDate(o.date)} · ${o.score}`} className="flex-1 max-w-12 flex flex-col items-center gap-1">
                    <span className="font-mono text-[11px]">{o.score}</span>
                    <span className="w-full bg-ink rounded-t-xs" style={{ height: `${Math.max(4, o.score * 1.2)}px` }} />
                    <span className="text-[10.5px] text-ink-3 whitespace-nowrap">{new Date(o.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                  </Link>
                ))}
              </div>
            </Panel>
            <Panel>
              <PanelHeader title="Competencies" />
              {data.dimensionsLocked ? <p className="p-4 text-[13px] text-ink-3">Dimension scores are part of Pro. Upgrades aren't available yet.</p> : comps.length === 0 ? <p className="p-4 text-[13px] text-ink-3">No per-dimension scores yet.</p> : (
                <ul className="divide-y divide-line">
                  {comps.map(([k, c]) => (
                    <li key={k} className="px-4 py-3 flex items-center gap-3 text-[13.5px]">
                      <span className="w-56 shrink-0">{c.name}</span><div className="flex-1"><ScoreBar value={c.latest ?? 0} /></div>
                      <span className="font-mono w-24 text-right text-[12.5px]">{c.latest} <span className="text-ink-3">avg {c.average}</span></span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        )}
      </Async>
    </div>
  )
}
