import { Badge, ButtonLink, Callout, Checkbox, EmptyState, PageHeader, Panel, PanelHeader } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import { api, ApiError, topicSlug, type Gap, type LearningTask } from '@/lib/api'
import { useApi } from '@/lib/useApi'

const sevTone = { high: 'bad', medium: 'warn', low: 'neutral' } as const

export default function LearningPlan() {
  const gaps = useApi<{ gaps: Gap[] }>('/learning/gaps')
  const tasks = useApi<{ tasks: LearningTask[] }>('/learning/tasks')
  const locked = tasks.error instanceof ApiError && tasks.error.status === 402
  const all = gaps.data?.gaps ?? []

  async function toggle(t: LearningTask) {
    const status = t.status === 'done' ? 'todo' : 'done'
    tasks.setData(d => d && { tasks: d.tasks.map(x => x.id === t.id ? { ...x, status } : x) })
    await api.patch(`/learning/tasks/${t.id}`, { status }).catch(() => tasks.reload())
  }

  return (
    <div>
      <PageHeader title="Learning plan" description="Built from concepts your interview reports found missing. On Pro, close a gap by reassessing it from its report." />
      <Async loading={gaps.loading} error={gaps.error} onRetry={gaps.reload}>
        {all.length === 0 ? <EmptyState title="Nothing to work on yet" body="After an interview, missing concepts become gaps here with study and practice tasks." action={<ButtonLink to="/app/interviews/new" variant="primary">Start an interview</ButtonLink>} /> : (
          <>
            {locked && <Callout tone="info" className="mb-5" title="Tasks are a Pro feature">{(tasks.error as ApiError).message} Your gaps are listed below.</Callout>}
            <div className="space-y-4">
              {all.map(g => {
                const ts = (tasks.data?.tasks ?? []).filter(t => t.gapId === g.id)
                return (
                  <Panel key={g.id}>
                    <PanelHeader title={g.subtopic} meta={`${g.subject} · ${g.competency}`}
                      action={<div className="flex gap-1.5"><Badge tone={sevTone[g.severity]}>{g.severity}</Badge><Badge tone={g.status === 'open' ? 'outline' : 'good'}>{g.status}</Badge></div>} />
                    <div className="px-4 py-3 space-y-2">
                      {ts.map(t => <Checkbox key={t.id} label={t.title} checked={t.status === 'done'} onChange={() => toggle(t)} />)}
                      {!ts.length && !locked && <p className="text-[13px] text-ink-3">No tasks.</p>}
                      <ButtonLink size="sm" variant="ghost" to={`/app/learn/${topicSlug(g.subtopic)}`}>Open topic</ButtonLink>
                    </div>
                  </Panel>
                )
              })}
            </div>
          </>
        )}
      </Async>
    </div>
  )
}
