import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Badge, ButtonLink, EmptyState, PageHeader, Panel } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import { fmtDate, type JDSummary } from '@/lib/api'
import { useApi } from '@/lib/useApi'

export default function JobList() {
  const { data, loading, error, reload } = useApi<{ jds: JDSummary[] }>('/jd')
  const jds = data?.jds ?? []
  return (
    <div>
      <PageHeader title="Job descriptions" description="Paste a JD to see which required skills your resume shows, and to aim interviews at it."
        actions={<ButtonLink to="/app/jobs/new" variant="primary"><Plus size={15} /> Add a JD</ButtonLink>} />
      <Async loading={loading} error={error} onRetry={reload}>
        {jds.length === 0 ? (
          <EmptyState title="No job descriptions yet" body="Add one to get a skills match against your resume." action={<ButtonLink to="/app/jobs/new" variant="primary">Add a JD</ButtonLink>} />
        ) : (
          <Panel className="divide-y divide-line">
            {jds.map(j => (
              <Link key={j.id} to={`/app/jobs/${j.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-paper">
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-[14px] truncate">{j.title || j.parsed.role || 'Untitled role'}</div>
                  <div className="text-[12.5px] text-ink-3">{j.parsed.required.length} required · {j.parsed.preferred.length} preferred skills{j.parsed.experience ? ` · ${j.parsed.experience.text}` : ''}</div>
                </div>
                <Badge tone="outline">{fmtDate(j.createdAt)}</Badge>
              </Link>
            ))}
          </Panel>
        )}
      </Async>
    </div>
  )
}
