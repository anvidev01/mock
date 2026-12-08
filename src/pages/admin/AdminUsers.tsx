import { useEffect, useState } from 'react'
import { Badge, Dialog, EmptyState, Input, PageHeader, Panel } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import { fmtDate, fmtLimit, type AdminUserDetail, type AdminUserRow } from '@/lib/api'
import { useApi } from '@/lib/useApi'

/** Users list, search and detail. Plan and usage only: transcripts are not available to admins. */
export default function AdminUsers() {
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  useEffect(() => { const t = setTimeout(() => setQuery(q.trim()), 250); return () => clearTimeout(t) }, [q])
  const { data, loading, error, reload } = useApi<{ total: number; users: AdminUserRow[] }>(`/admin/users${query ? `?q=${encodeURIComponent(query)}` : ''}`)
  const [openId, setOpenId] = useState<string | null>(null)
  const detail = useApi<AdminUserDetail>(openId ? `/admin/users/${openId}` : null)
  const users = data?.users ?? []

  return (
    <div>
      <PageHeader title="Users" description={data ? `${data.total} accounts. Plan and usage only; transcripts and resumes are not shown here.` : undefined}
        actions={<Input type="search" placeholder="Search by email" value={q} onChange={e => setQ(e.target.value)} aria-label="Search users" className="w-64" />} />
      <Async loading={loading} error={error} onRetry={reload}>
        {users.length === 0 ? <EmptyState title={query ? 'No users match' : 'No users yet'} /> : (
          <Panel className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead className="text-left text-[12px] text-ink-3">
                <tr className="border-b border-line">{['Email', 'Name', 'Plan', 'Role', 'Interviews', 'Last interview', 'Joined'].map(h => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b border-line last:border-0 hover:bg-paper-2/50 cursor-pointer" onClick={() => setOpenId(u.id)}>
                    <td className="px-4 py-2.5"><button className="hover:underline text-left">{u.email}</button></td>
                    <td className="px-4 py-2.5 text-ink-2">{u.fullName ?? '—'}</td>
                    <td className="px-4 py-2.5"><Badge tone={u.tier === 'Free' ? 'outline' : 'good'}>{u.tier}</Badge></td>
                    <td className="px-4 py-2.5 text-ink-2">{u.role}</td>
                    <td className="px-4 py-2.5 font-mono tabular">{u.interviews}</td>
                    <td className="px-4 py-2.5 text-ink-2">{u.lastInterviewAt ? fmtDate(u.lastInterviewAt) : '—'}</td>
                    <td className="px-4 py-2.5 text-ink-2">{fmtDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}
      </Async>
      <Dialog open={!!openId} onClose={() => setOpenId(null)} title={detail.data?.user.email ?? 'User'} width={520}>
        <Async loading={detail.loading} error={detail.error} onRetry={detail.reload}>
          {detail.data && (() => {
            const d = detail.data
            const row = (k: string, v: React.ReactNode) => <div className="flex justify-between gap-4 py-1.5 border-b border-line last:border-0"><dt className="text-ink-3">{k}</dt><dd className="text-right">{v}</dd></div>
            return (
              <dl className="text-[13.5px]">
                {row('Name', d.user.fullName ?? '—')}
                {row('Target role', d.user.targetRole ?? '—')}
                {row('Plan', d.user.tier)}
                {row('Role', d.user.role)}
                {row('Joined', fmtDate(d.user.createdAt))}
                {d.user.deletionRequestedAt && row('Deletion requested', fmtDate(d.user.deletionRequestedAt))}
                {row('Interviews this month', `${d.usage.interviews.used} of ${fmtLimit(d.usage.interviews.limit)}`)}
                {row('Resume analyses this month', `${d.usage.resumeAnalyses.used} of ${fmtLimit(d.usage.resumeAnalyses.limit)}`)}
                {row('JD matches this month', `${d.usage.jdMatches.used} of ${fmtLimit(d.usage.jdMatches.limit)}`)}
                {row('Resume versions', d.usage.resumes)}
                {row('Interviews by status', Object.entries(d.interviewsByStatus).map(([k, v]) => `${k} ${v}`).join(' · ') || 'none')}
                {row('Reports', `${d.reports.count}${d.reports.averageOverall !== null ? ` · average ${d.reports.averageOverall}` : ''}`)}
                {row('AI calls', `${d.ai.calls} · est. $${d.ai.estCostUsd.toFixed(4)}`)}
              </dl>
            )
          })()}
        </Async>
      </Dialog>
    </div>
  )
}
