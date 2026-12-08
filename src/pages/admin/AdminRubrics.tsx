import { PageHeader, Panel } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import type { AdminRubrics as Rubrics } from '@/lib/api'
import { useApi } from '@/lib/useApi'

/** Read-only view of the server rubric (server/src/domain/rubric.ts): dimension weights per interview type. */
export default function AdminRubrics() {
  const { data, loading, error, reload } = useApi<Rubrics>('/admin/rubrics')
  return (
    <div>
      <PageHeader title="Rubrics" description="Read-only. Weights come from the server rubric source and drive the overall score. A dash means the dimension is not scored for that type." />
      <Async loading={loading} error={error} onRetry={reload}>
        {data && (
          <Panel className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-ink-3">
                  <th className="px-4 py-2 font-medium">Dimension</th>
                  {data.types.map(t => <th key={t.type} className="px-3 py-2 font-medium text-right">{t.type}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.dimensions.map(d => (
                  <tr key={d.key} className="border-b border-line last:border-0">
                    <td className="px-4 py-2">{d.name}</td>
                    {data.types.map(t => <td key={t.type} className="px-3 py-2 text-right font-mono tabular">{t.weights[d.key] ? `${t.weights[d.key]}%` : <span className="text-ink-4">—</span>}</td>)}
                  </tr>
                ))}
                <tr className="text-ink-3">
                  <td className="px-4 py-2">Total</td>
                  {data.types.map(t => <td key={t.type} className="px-3 py-2 text-right font-mono tabular">{Object.values(t.weights).reduce((a, b) => a + b, 0)}%</td>)}
                </tr>
              </tbody>
            </table>
          </Panel>
        )}
      </Async>
    </div>
  )
}
