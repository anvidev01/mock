import { Link } from 'react-router-dom'
import { PageHeader, Panel, PanelHeader, Stat } from '@/components/ui/primitives'
import { BarChart } from '@/components/ui/charts'
import { Async } from '@/components/app/kit'
import type { AdminOverview as Overview } from '@/lib/api'
import { useApi } from '@/lib/useApi'

const short = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** Admin overview, backed by /admin/overview. Every number is a live count. */
export default function AdminOverview() {
  const { data, loading, error, reload } = useApi<Overview>('/admin/overview')
  return (
    <div>
      <PageHeader title="Overview" description="Live counts from the database." />
      <Async loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-5" data-testid="admin-overview">
              <Panel className="p-4"><Stat label="Users" value={data.users} /></Panel>
              <Panel className="p-4"><Stat label="Signups, last 7 days" value={data.signups7d} /></Panel>
              <Panel className="p-4"><Stat label="Interviews" value={data.interviews} /></Panel>
              <Panel className="p-4"><Stat label="Reports generated" value={data.reports} /></Panel>
              <Panel className="p-4"><Stat label="AI failures, 30 days" value={data.aiFailures30d} sub={`of ${data.aiCalls30d} calls`} /></Panel>
              <Panel className="p-4"><Link to="/admin/questions" className="block hover:opacity-80"><Stat label="Review queue" value={data.reviewQueue} sub="questions in review" /></Link></Panel>
            </div>
            <Panel>
              <PanelHeader title="Interviews per day" meta="last 14 days, UTC" />
              <div className="p-4">
                {data.interviewsPerDay.every(d => d.count === 0)
                  ? <p className="text-[13px] text-ink-3 py-6 text-center">No interviews in the last 14 days.</p>
                  : <BarChart labels={data.interviewsPerDay.map(d => short(d.day))} values={data.interviewsPerDay.map(d => d.count)} highlightLast />}
              </div>
            </Panel>
          </>
        )}
      </Async>
    </div>
  )
}
