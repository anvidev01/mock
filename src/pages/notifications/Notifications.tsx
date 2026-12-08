import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Badge, Button, ButtonLink, EmptyState, PageHeader, Tabs } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import { useApi } from '@/lib/useApi'
import { api, errorMessage, fmtDate, NOTIFICATIONS_CHANGED, type AppNotification } from '@/lib/api'
import { cn } from '@/lib/cn'

type Filter = 'all' | 'unread' | 'reports' | 'learning' | 'account'
const typeLabel: Record<string, string> = { report_ready: 'Report', learning_tasks: 'Learning', resume_parsed: 'Resume' }
const filterTypes: Record<Exclude<Filter, 'all' | 'unread'>, string[]> = { reports: ['report_ready'], learning: ['learning_tasks'], account: ['resume_parsed'] }
const changed = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED))

export default function Notifications() {
  const { data, error, loading, reload, setData } = useApi<{ notifications: AppNotification[]; unread: number }>('/notifications')
  const items = data?.notifications ?? []
  const unread = data?.unread ?? 0
  const [filter, setFilter] = useState<Filter>('all')
  const [opError, setOpError] = useState<string | null>(null)

  const visible = useMemo(() => items.filter(n =>
    filter === 'all' ? true : filter === 'unread' ? !n.readAt : filterTypes[filter].includes(n.type)), [items, filter])
  const days = useMemo(() => {
    const out: { day: string; list: AppNotification[] }[] = []
    for (const n of visible) {
      const day = fmtDate(n.createdAt)
      const g = out.find(d => d.day === day)
      if (g) g.list.push(n); else out.push({ day, list: [n] })
    }
    return out
  }, [visible])

  const markRead = async (n: AppNotification) => {
    if (n.readAt) return
    try {
      const r = await api.post<{ unread: number }>(`/notifications/${n.id}/read`)
      setData({ notifications: items.map(x => x.id === n.id ? { ...x, readAt: new Date().toISOString() } : x), unread: r.unread }); changed()
    } catch (e) { setOpError(errorMessage(e)) }
  }
  const markAll = async () => {
    try {
      await api.post('/notifications/read-all')
      const now = new Date().toISOString()
      setData({ notifications: items.map(x => ({ ...x, readAt: x.readAt ?? now })), unread: 0 }); changed()
    } catch (e) { setOpError(errorMessage(e)) }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="Notifications" description="Reports, learning tasks and resume results as they happen."
        actions={unread > 0 ? <Button variant="secondary" size="sm" onClick={markAll}>Mark all as read</Button> : undefined} />
      <Async loading={loading} error={error} onRetry={reload}>
        <Tabs value={filter} onChange={setFilter} className="mb-5" tabs={[
          { value: 'all', label: 'All', count: items.length },
          { value: 'unread', label: 'Unread', count: unread },
          { value: 'reports', label: 'Reports' },
          { value: 'learning', label: 'Learning' },
          { value: 'account', label: 'Resume' },
        ]} />
        {opError && <p role="alert" className="mb-3 text-[13px] text-bad">{opError}</p>}
        {items.length === 0 ? (
          <EmptyState title="No notifications yet" body="You will hear from us here when an interview report is ready, learning tasks are due or a resume finishes parsing."
            action={<ButtonLink to="/app/interviews/new" variant="secondary" size="sm">Start an interview</ButtonLink>} />
        ) : visible.length === 0 ? <p className="text-[13.5px] text-ink-3">Nothing in this view.</p> : (
          <div className="space-y-6">
            {days.map(d => (
              <section key={d.day}>
                <h2 className="eyebrow mb-2">{d.day}</h2>
                <ul className="divide-y divide-line border border-line rounded-md bg-surface">
                  {d.list.map(n => (
                    <li key={n.id} data-testid="notification" className={cn('flex items-start gap-3 px-4 py-3', !n.readAt && 'bg-paper/60')}>
                      <span className={cn('mt-2 size-2 rounded-full shrink-0', n.readAt ? 'bg-transparent' : 'bg-signal')} aria-label={n.readAt ? undefined : 'Unread'} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="neutral">{typeLabel[n.type] ?? n.type}</Badge>
                          <span className="text-[12px] text-ink-3 font-mono">{new Date(n.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div className="mt-1 text-[14px] font-medium">{n.title}</div>
                        <p className="text-[13px] text-ink-2">{n.body}</p>
                        <div className="mt-1.5 flex gap-3 text-[12.5px]">
                          {n.link && <Link to={n.link} onClick={() => markRead(n)} className="inline-flex items-center gap-1 text-ink-2 underline underline-offset-4 decoration-line-2 hover:decoration-ink">Open <ArrowRight size={12} /></Link>}
                          {!n.readAt && <button type="button" onClick={() => markRead(n)} className="text-ink-3 hover:text-ink-2">Mark as read</button>}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Async>
    </div>
  )
}
