import { useState } from 'react'
import { Badge, EmptyState, PageHeader, Panel, PanelHeader, Segmented, Stat } from '@/components/ui/primitives'
import { BarChart } from '@/components/ui/charts'
import { Async } from '@/components/app/kit'
import type { AdminAiUsage } from '@/lib/api'
import { useApi } from '@/lib/useApi'

const usd = (n: number) => n === 0 ? '$0' : n < 0.01 ? `$${n.toFixed(5)}` : `$${n.toFixed(2)}`
const pct = (n: number) => `${(n * 100).toFixed(1)}%`
const ms = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${n} ms`
const tok = (n: number) => n.toLocaleString()
const short = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** AI usage and estimated cost from ai_usage_events. Free-tier models estimate as $0. */
export default function AdminUsage() {
  const [days, setDays] = useState<'7' | '14' | '30'>('14')
  const { data, loading, error, reload } = useApi<AdminAiUsage>(`/admin/ai-usage?days=${days}`)
  return (
    <div>
      <PageHeader title="AI usage and cost" description="Every model call is logged with tokens, estimated cost and latency. Models without a price entry (free tiers) estimate as $0."
        actions={<Segmented size="sm" value={days} onChange={setDays} options={[{ value: '7', label: '7 days' }, { value: '14', label: '14 days' }, { value: '30', label: '30 days' }]} />} />
      <Async loading={loading} error={error} onRetry={reload}>
        {data && (data.totals.calls === 0 ? <EmptyState title="No AI calls in this period" /> : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-5">
              <Panel className="p-4"><Stat label="Calls" value={data.totals.calls} /></Panel>
              <Panel className="p-4"><Stat label="Error rate" value={pct(data.totals.errorRate)} sub={`${data.totals.errors} failed`} /></Panel>
              <Panel className="p-4"><Stat label="Tokens" value={tok(data.totals.inputTokens + data.totals.outputTokens)} sub={`${tok(data.totals.inputTokens)} in · ${tok(data.totals.outputTokens)} out`} /></Panel>
              <Panel className="p-4"><Stat label="Est. cost" value={usd(data.totals.estCostUsd)} sub={`${usd(data.totals.avgCostPerCallUsd)} per call`} /></Panel>
              <Panel className="p-4"><Stat label="Latency p50" value={ms(data.totals.p50LatencyMs)} /></Panel>
              <Panel className="p-4"><Stat label="Latency p95" value={ms(data.totals.p95LatencyMs)} /></Panel>
            </div>
            <Panel className="mb-5">
              <PanelHeader title="Calls per day" meta="UTC" />
              <div className="p-4"><BarChart labels={data.byDay.map(d => short(d.day))} values={data.byDay.map(d => d.calls)} highlightLast /></div>
            </Panel>
            <Panel className="mb-5 overflow-x-auto">
              <PanelHeader title="By feature" />
              <table className="w-full text-[13px]">
                <thead className="text-left text-[12px] text-ink-3">
                  <tr className="border-b border-line">{['Feature', 'Models', 'Calls', 'Errors', 'Tokens in / out', 'Est. cost', 'Per call', 'p50', 'p95'].map(h => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {data.byTask.map(t => (
                    <tr key={t.task} className="border-b border-line last:border-0">
                      <td className="px-4 py-2 font-mono">{t.task}</td>
                      <td className="px-4 py-2 text-ink-2">{t.models.join(', ')}</td>
                      <td className="px-4 py-2 font-mono tabular">{t.calls}</td>
                      <td className="px-4 py-2 font-mono tabular">{t.errors} ({pct(t.errorRate)})</td>
                      <td className="px-4 py-2 font-mono tabular">{tok(t.inputTokens)} / {tok(t.outputTokens)}</td>
                      <td className="px-4 py-2 font-mono tabular">{usd(t.estCostUsd)}</td>
                      <td className="px-4 py-2 font-mono tabular">{usd(t.avgCostPerCallUsd)}</td>
                      <td className="px-4 py-2 font-mono tabular">{ms(t.p50LatencyMs)}</td>
                      <td className="px-4 py-2 font-mono tabular">{ms(t.p95LatencyMs)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
            <Panel className="overflow-x-auto">
              <PanelHeader title="Recent calls" meta="latest 25" />
              <table className="w-full text-[13px]">
                <thead className="text-left text-[12px] text-ink-3">
                  <tr className="border-b border-line">{['Time', 'Feature', 'Model', 'Tokens in / out', 'Est. cost', 'Latency', 'Result'].map(h => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {data.recent.map((r, i) => (
                    <tr key={i} className="border-b border-line last:border-0">
                      <td className="px-4 py-2 text-ink-2">{new Date(r.createdAt).toLocaleString()}</td>
                      <td className="px-4 py-2 font-mono">{r.task}</td>
                      <td className="px-4 py-2 text-ink-2">{r.model}</td>
                      <td className="px-4 py-2 font-mono tabular">{tok(r.inputTokens)} / {tok(r.outputTokens)}</td>
                      <td className="px-4 py-2 font-mono tabular">{usd(r.estCostUsd)}</td>
                      <td className="px-4 py-2 font-mono tabular">{ms(r.latencyMs)}</td>
                      <td className="px-4 py-2"><Badge tone={r.ok ? 'good' : 'bad'}>{r.ok ? 'ok' : 'failed'}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          </>
        ))}
      </Async>
    </div>
  )
}
