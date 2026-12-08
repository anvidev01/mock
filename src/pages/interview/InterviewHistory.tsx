import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Badge, ButtonLink, EmptyState, PageHeader, Panel } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import { fmtDate, fmtMins, type InterviewListItem } from '@/lib/api'
import { usageRuleText } from '@/lib/usage'
import { useApi } from '@/lib/useApi'

const tone = { completed: 'good', abandoned: 'neutral', in_progress: 'info', paused: 'warn', created: 'outline' } as const

export default function InterviewHistory() {
  const { data, loading, error, reload } = useApi<{ interviews: InterviewListItem[] }>('/interviews')
  const list = data?.interviews ?? []
  return (
    <div>
      <PageHeader title="Interviews" description={`Every session you have started, with its report when one exists. ${usageRuleText(null)}`}
        actions={<ButtonLink to="/app/interviews/new" variant="primary"><Plus size={15} /> New interview</ButtonLink>} />
      <Async loading={loading} error={error} onRetry={reload}>
        {list.length === 0 ? <EmptyState title="No interviews yet" body="Start one to get a report with quoted evidence and a learning plan." action={<ButtonLink to="/app/interviews/new" variant="primary">Start an interview</ButtonLink>} /> : (
          <Panel className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead><tr className="text-left text-ink-3 text-[12.5px] border-b border-line"><th className="px-4 py-2 font-normal">Date</th><th className="font-normal">Type</th><th className="font-normal">Mode</th><th className="font-normal">Time</th><th className="font-normal">Status</th><th className="font-normal text-right px-4">Score</th></tr></thead>
              <tbody className="divide-y divide-line">
                {list.map(i => {
                  const open = i.status === 'created' || i.status === 'in_progress' || i.status === 'paused'
                  return (
                    <tr key={i.id} className="hover:bg-paper">
                      <td className="px-4 py-2.5">{fmtDate(i.createdAt)}</td>
                      <td>{i.type}{i.isReassessment && <span className="text-ink-3"> · reassessment</span>}</td>
                      <td className="capitalize">{i.mode}</td>
                      <td>{fmtMins(i.activeSeconds)}{!i.countsTowardUsage && i.status !== 'created' && <span className="text-ink-3 text-[12px]"> · free</span>}</td>
                      <td><Badge tone={tone[i.status]}>{i.status === 'created' ? 'not started' : i.status.replace('_', ' ')}</Badge></td>
                      <td className="text-right px-4">
                        {i.reportId ? <Link className="underline underline-offset-2 font-mono" to={`/app/interviews/${i.id}/report`}>{i.overall}</Link>
                          : open ? <Link className="underline underline-offset-2" to={`/app/interviews/live?id=${i.id}`}>Continue</Link>
                          : i.status === 'completed' ? <Link className="underline underline-offset-2" to={`/app/interviews/${i.id}/report`}>Get report</Link> : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>
        )}
      </Async>
    </div>
  )
}
