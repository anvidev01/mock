import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button, Dialog, Input, Label, Hint, Select, Textarea, Toggle } from '@/components/ui/primitives'
import { dimensions, questions } from '@/data/report'

export function ShareDialog({ open, onClose, reportId }: { open: boolean; onClose: () => void; reportId: string }) {
  const [transcript, setTranscript] = useState(true)
  const [speech, setSpeech] = useState(false)
  const [copied, setCopied] = useState(false)
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  const link = `https://mocklingo.app/r/${reportId}-k7q2m`

  const copy = async () => {
    try { await navigator.clipboard.writeText(link) } catch { /* clipboard blocked; the link is still selectable */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <Dialog open={open} onClose={onClose} title="Share with a mentor" width={520}
      footer={<Button variant="secondary" size="sm" onClick={onClose}>Done</Button>}>
      <p>Anyone with the link can read this report without signing in. It stops working after 7 days, or when you turn it off in Settings.</p>
      <div className="mt-4">
        <Label htmlFor="share-link">Read-only link</Label>
        <div className="flex gap-2">
          <Input id="share-link" readOnly value={link} onFocus={e => e.currentTarget.select()} className="font-mono text-[12.5px]" />
          <Button variant="secondary" onClick={copy} aria-live="polite">
            {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
          </Button>
        </div>
      </div>
      <div className="mt-3 divide-y divide-line border-y border-line">
        <Toggle checked={transcript} onChange={setTranscript} label="Include your transcribed answers" description="Your mentor sees what you said for each question." />
        <Toggle checked={speech} onChange={setSpeech} label="Include speech stats" description="Pace, filler words and pauses." />
      </div>
      <form className="mt-4" onSubmit={e => { e.preventDefault(); if (email.includes('@')) { setSent(email); setEmail('') } }}>
        <Label htmlFor="share-email">Or email it</Label>
        <div className="flex gap-2">
          <Input id="share-email" type="email" placeholder="mentor@college.edu.in" value={email} onChange={e => setEmail(e.target.value)} />
          <Button type="submit" variant="primary" disabled={!email.includes('@')}>Send</Button>
        </div>
        {sent && <Hint className="text-good">Sent to {sent}. They'll get the same link.</Hint>}
      </form>
    </Dialog>
  )
}

export type DisputeTarget = string // 'dim:<key>' | 'q:<n>'

export function DisputeDialog({ open, onClose, initial, onSubmit }: {
  open: boolean; onClose: () => void; initial: DisputeTarget; onSubmit: (target: DisputeTarget, reason: string) => void
}) {
  const [target, setTarget] = useState(initial)
  const [reason, setReason] = useState('')
  const [lastInitial, setLastInitial] = useState(initial)
  if (initial !== lastInitial) { setLastInitial(initial); setTarget(initial); setReason('') }

  return (
    <Dialog open={open} onClose={onClose} title="Dispute a score" width={520}
      footer={<>
        <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
        <Button variant="primary" size="sm" disabled={reason.trim().length < 15} onClick={() => { onSubmit(target, reason.trim()); setReason('') }}>Send for review</Button>
      </>}>
      <p>A reviewer re-scores the item against the same rubric using the recording and transcript. We email you when it has been re-checked. If the score changes, your readiness and learning plan update too.</p>
      <div className="mt-4 space-y-3">
        <div>
          <Label htmlFor="dispute-target">What are you disputing?</Label>
          <Select id="dispute-target" value={target} onChange={e => setTarget(e.target.value)}>
            <optgroup label="Dimensions">
              {dimensions.map(d => <option key={d.key} value={`dim:${d.key}`}>{d.name} ({d.score})</option>)}
            </optgroup>
            <optgroup label="Questions">
              {questions.map(q => <option key={q.n} value={`q:${q.n}`}>Q{q.n} · {q.topic} ({q.score})</option>)}
            </optgroup>
          </Select>
        </div>
        <div>
          <Label htmlFor="dispute-reason">Why do you think it's wrong?</Label>
          <Textarea id="dispute-reason" value={reason} onChange={e => setReason(e.target.value)}
            placeholder="e.g. The transcript at 17:48 missed that I said 'SELECT FOR UPDATE' before the decrement." />
          <Hint>Point to a timestamp if you can. At least 15 characters.</Hint>
        </div>
      </div>
    </Dialog>
  )
}
