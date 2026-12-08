import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { Button, Hint, Input, Label, PageHeader, Panel, Textarea } from '@/components/ui/primitives'
import { ErrorNote } from '@/components/app/kit'
import { api, type JD } from '@/lib/api'

export default function JobNew() {
  const nav = useNavigate()
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function save() {
    setBusy(true); setError(null)
    try {
      const r = await api.post<{ jd: JD }>('/jd', { text, title: title.trim() || undefined })
      nav(`/app/jobs/${r.jd.id}`)
    } catch (e) { setError(e); setBusy(false) }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow={<Link to="/app/jobs" className="hover:text-ink">Job descriptions /</Link>} title="Add a job description" />
      <ErrorNote error={error} className="mb-4" />
      <Panel className="p-5 space-y-4">
        <div><Label htmlFor="jd-title">Title (optional)</Label><Input id="jd-title" className="h-10" value={title} onChange={e => setTitle(e.target.value)} placeholder="Taken from the JD if left empty" /></div>
        <div><Label htmlFor="jd-text">Job description</Label>
          <Textarea id="jd-text" rows={16} value={text} onChange={e => setText(e.target.value)} placeholder="Paste the full job description" />
          <Hint>{text.length} characters (minimum 80).</Hint></div>
        <div className="flex justify-end"><Button variant="primary" onClick={save} disabled={busy || text.trim().length < 80}>{busy && <LoaderCircle size={14} className="animate-spin" />}Save and analyse</Button></div>
      </Panel>
    </div>
  )
}
