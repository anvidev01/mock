import { useState } from 'react'
import { Badge, Button, Dialog, EmptyState, PageHeader, Panel, Segmented, Textarea } from '@/components/ui/primitives'
import { Async, ErrorNote } from '@/components/app/kit'
import { api, fmtDate, type BankQuestion, type QuestionReview } from '@/lib/api'
import { useApi } from '@/lib/useApi'

type Status = BankQuestion['status']
const tone = { draft: 'outline', in_review: 'warn', approved: 'good', retired: 'neutral' } as const
const label: Record<Status, string> = { draft: 'Draft', in_review: 'In review', approved: 'Approved', retired: 'Retired' }
/** Mirrors the server's allowed transitions (server/src/modules/admin.ts). */
const next: Record<Status, { to: Status; action: string }[]> = {
  draft: [{ to: 'in_review', action: 'Send to review' }, { to: 'retired', action: 'Retire' }],
  in_review: [{ to: 'approved', action: 'Approve' }, { to: 'draft', action: 'Back to draft' }, { to: 'retired', action: 'Retire' }],
  approved: [{ to: 'retired', action: 'Retire' }, { to: 'in_review', action: 'Re-review' }],
  retired: [{ to: 'draft', action: 'Restore to draft' }],
}

/** Question review workflow: draft → in review → approved → retired, each move with a comment. */
export default function AdminQuestions() {
  const [status, setStatus] = useState<Status | 'all'>('in_review')
  const { data, loading, error, reload, setData } = useApi<{ questions: BankQuestion[] }>(`/admin/questions${status === 'all' ? '' : `?status=${status}`}`)
  const [pending, setPending] = useState<{ q: BankQuestion; to: Status; action: string } | null>(null)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<unknown>(null)
  const [historyFor, setHistoryFor] = useState<string | null>(null)
  const history = useApi<{ reviews: QuestionReview[] }>(historyFor ? `/admin/questions/${historyFor}/reviews` : null)
  const qs = data?.questions ?? []

  async function submit() {
    if (!pending) return
    setBusy(true); setActionError(null)
    try {
      const r = await api.post<{ question: BankQuestion }>(`/admin/questions/${pending.q.id}/review`, { status: pending.to, comment: comment.trim() })
      setData(d => d && { questions: status === 'all' ? d.questions.map(x => x.id === r.question.id ? r.question : x) : d.questions.filter(x => x.id !== r.question.id) })
      setPending(null); setComment('')
      if (historyFor === r.question.id) void history.reload()
    } catch (e) { setActionError(e) } finally { setBusy(false) }
  }

  return (
    <div>
      <PageHeader title="Question review" description="Only approved questions are retrieved by the interviewer. Every status change needs a short comment and is kept in the history."
        actions={<Segmented size="sm" value={status} onChange={setStatus} options={[{ value: 'in_review', label: 'In review' }, { value: 'draft', label: 'Draft' }, { value: 'approved', label: 'Approved' }, { value: 'retired', label: 'Retired' }, { value: 'all', label: 'All' }]} />} />
      <Async loading={loading} error={error} onRetry={reload}>
        {qs.length === 0 ? <EmptyState title="No questions with this status" /> : (
          <Panel className="divide-y divide-line">
            {qs.map(q => (
              <div key={q.id} className="px-4 py-3">
                <div className="flex gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px]">{q.text}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-ink-3">
                      <Badge tone={tone[q.status]}>{label[q.status]}</Badge>{q.type} · {q.subject} · {q.topic} · {q.difficulty} · {q.source} · {fmtDate(q.updatedAt)}
                      <button className="underline underline-offset-2 hover:text-ink" onClick={() => setHistoryFor(h => h === q.id ? null : q.id)}>{historyFor === q.id ? 'Hide history' : 'History'}</button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 shrink-0 items-start justify-end">
                    {next[q.status].map((n, i) => <Button key={n.to} size="sm" variant={i === 0 ? 'secondary' : 'ghost'} onClick={() => { setPending({ q, ...n }); setComment(''); setActionError(null) }}>{n.action}</Button>)}
                  </div>
                </div>
                {historyFor === q.id && (
                  <div className="mt-2 ml-1 border-l-2 border-line pl-3 text-[12.5px]">
                    <Async loading={history.loading} error={history.error} onRetry={history.reload}>
                      {(history.data?.reviews ?? []).length === 0 ? <p className="text-ink-3">No review history.</p> : history.data!.reviews.map(r => (
                        <p key={r.id} className="py-0.5"><span className="text-ink-3">{fmtDate(r.createdAt)} · {r.adminEmail ?? 'deleted admin'} · {label[r.fromStatus as Status] ?? r.fromStatus} → {label[r.toStatus as Status] ?? r.toStatus}:</span> {r.comment}</p>
                      ))}
                    </Async>
                  </div>
                )}
              </div>
            ))}
          </Panel>
        )}
      </Async>
      <Dialog open={!!pending} onClose={() => setPending(null)} title={pending ? `${pending.action}: comment required` : ''}
        footer={<><Button variant="ghost" onClick={() => setPending(null)}>Cancel</Button><Button variant="primary" disabled={busy || comment.trim().length < 3} onClick={submit}>{busy ? 'Saving…' : pending?.action}</Button></>}>
        <p className="text-[13px] text-ink-2 mb-3">{pending?.q.text}</p>
        <Textarea rows={3} value={comment} onChange={e => setComment(e.target.value)} placeholder="Why this change? (at least 3 characters)" aria-label="Review comment" />
        <ErrorNote error={actionError} className="mt-3" />
      </Dialog>
    </div>
  )
}
