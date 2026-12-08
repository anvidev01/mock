import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Badge, ButtonLink, Callout, Checkbox, Panel, PanelHeader } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import { MissingRecord } from '@/components/ui/MissingRecord'
import { api, ApiError, fmtDate, type LearningTask, type LearningTopic } from '@/lib/api'
import { useApi } from '@/lib/useApi'

const sevTone = { high: 'bad', medium: 'warn', low: 'neutral' } as const

/** A learning topic built only from the signed-in user's own knowledge gaps and tasks. */
export default function TopicDetail() {
  const { topic = '' } = useParams()
  const r = useApi<LearningTopic>(`/learning/topics/${encodeURIComponent(topic)}`)
  if (r.error instanceof ApiError && r.error.status === 404) {
    return <MissingRecord back="/app/learn" backLabel="Learning plan" title="Topic not found" body={`There is no topic called "${topic}" in your plan. Topics come from concepts your interview reports found missing.`} />
  }
  return (
    <Async loading={r.loading} error={r.error} onRetry={r.reload}>
      {r.data && <TopicBody data={r.data} setTasks={(tasks) => r.setData(d => d && { ...d, tasks })} reload={r.reload} />}
    </Async>
  )
}

function TopicBody({ data, setTasks, reload }: { data: LearningTopic; setTasks: (t: LearningTask[]) => void; reload: () => void }) {
  const { topic, gaps, tasks } = data
  async function toggle(t: LearningTask) {
    const status = t.status === 'done' ? 'todo' : 'done'
    setTasks((tasks ?? []).map(x => x.id === t.id ? { ...x, status } : x))
    await api.patch(`/learning/tasks/${t.id}`, { status }).catch(() => reload())
  }
  const latest = gaps.find(g => g.interviewId)
  return (
    <div>
      <Link to="/app/learn" className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink"><ArrowLeft size={14} /> Learning plan</Link>
      <div className="mt-3 pb-5 mb-6 border-b border-line flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div className="min-w-0">
          <div className="eyebrow">{topic.subject} · {topic.competency}</div>
          <h1 className="mt-1.5 text-[22px] font-semibold leading-tight">{topic.subtopic}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
            <Badge tone={sevTone[topic.severity]}>{topic.severity} severity</Badge>
            <Badge tone={topic.status === 'open' ? 'outline' : 'good'}>{topic.status}</Badge>
          </div>
        </div>
        {topic.status === 'open' && latest?.interviewId && (data.reassessment
          ? <ButtonLink to={`/app/interviews/${latest.interviewId}/report`} variant="primary">Reassess from the report</ButtonLink>
          : <span className="text-[12.5px] text-ink-3 max-w-xs">Reassessment is part of Pro. Upgrades aren't available yet.</span>)}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] items-start">
        <Panel>
          <PanelHeader title="Where this came up" meta={`${gaps.length} report${gaps.length === 1 ? '' : 's'}`} />
          <ul className="divide-y divide-line">
            {gaps.map(g => (
              <li key={g.id} className="px-4 py-3 text-[13.5px]">
                <div className="flex items-center gap-2"><span className="flex-1">{g.reportType ?? 'Interview'}{g.reportDate && <span className="text-ink-3"> · {fmtDate(g.reportDate)}</span>}</span>
                  <Badge tone={g.status === 'open' ? 'outline' : 'good'}>{g.status}</Badge></div>
                {g.question && <p className="mt-1 text-ink-2">Question: {g.question}</p>}
                {g.interviewId && <Link to={`/app/interviews/${g.interviewId}/report`} className="mt-1 inline-block text-[12.5px] text-ink-3 underline">Open report</Link>}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <PanelHeader title="Tasks" />
          <div className="px-4 py-3 space-y-2">
            {data.tasksLocked ? <Callout tone="info" title="Tasks are part of Pro">Upgrades aren't available yet. Study the concept above, then take another interview.</Callout>
              : tasks?.length ? tasks.map(t => <Checkbox key={t.id} label={t.title} checked={t.status === 'done'} onChange={() => toggle(t)} />)
                : <p className="text-[13px] text-ink-3">No tasks for this topic.</p>}
            <p className="pt-2 text-[12.5px] text-ink-3">Reading material: see the <Link to="/app/library" className="underline">library</Link>.</p>
          </div>
        </Panel>
      </div>
    </div>
  )
}
