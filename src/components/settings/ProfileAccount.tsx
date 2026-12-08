import { useState } from 'react'
import { Monitor, Smartphone, Upload } from 'lucide-react'
import { Avatar, Badge, Button, Dialog, Hint, Input, Label, Select, Textarea, Segmented } from '@/components/ui/primitives'
import { profileDefaults, sessions as sessionSeed, signInMethods, targetRoles } from '@/data/account'
import { user } from '@/data/user'
import { Block, Note, SaveButton } from './kit'

export function ProfileSection() {
  const [p, setP] = useState(profileDefaults)
  const [dirty, setDirty] = useState(false)
  const [photo, setPhoto] = useState(false)
  const set = <K extends keyof typeof p>(k: K, v: (typeof p)[K]) => { setP(prev => ({ ...prev, [k]: v })); setDirty(true) }

  return (
    <div>
      <Block title="Photo" description="Optional. Only shown to you and in the top bar. Interviewers never see it.">
        <div className="flex items-center gap-4">
          {photo
            ? <span className="size-16 rounded-full bg-paper-2 border border-line-2 hatch" aria-label="Uploaded photo placeholder" />
            : <Avatar name={p.name} size={64} />}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setPhoto(true)}><Upload size={14} strokeWidth={1.75} /> {photo ? 'Replace' : 'Upload photo'}</Button>
            {photo && <Button size="sm" variant="ghost" onClick={() => setPhoto(false)}>Remove</Button>}
          </div>
        </div>
        <Hint>JPG or PNG, up to 2 MB. Square crops look best.</Hint>
      </Block>

      <Block title="About you" description="Used to pick question difficulty and the examples interviewers use. Changing your target role re-weights your readiness score.">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label htmlFor="pf-name">Full name</Label>
            <Input id="pf-name" value={p.name} onChange={e => set('name', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="pf-college">College</Label>
            <Input id="pf-college" value={p.college} onChange={e => set('college', e.target.value)} />
          </div>
          <div>
            <Label htmlFor="pf-degree">Degree and branch</Label>
            <Input id="pf-degree" value={p.degree} onChange={e => set('degree', e.target.value)} />
          </div>
          <div className="grid grid-cols-[1fr_6rem] gap-3">
            <div>
              <Label htmlFor="pf-grad">Graduating</Label>
              <Select id="pf-grad" value={p.graduation} onChange={e => set('graduation', e.target.value)}>
                {['June 2026', 'June 2027', 'June 2028', 'Already graduated'].map(o => <option key={o}>{o}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="pf-cgpa">CGPA</Label>
              <Input id="pf-cgpa" className="font-mono" value={p.cgpa} onChange={e => set('cgpa', e.target.value)} inputMode="decimal" />
            </div>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="pf-role">Target role</Label>
            <Select id="pf-role" value={p.targetRole} onChange={e => set('targetRole', e.target.value)}>
              {targetRoles.map(r => <option key={r}>{r}</option>)}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Experience</Label>
            <Segmented value={p.experience} onChange={v => set('experience', v)} className="flex-wrap"
              options={[{ value: 'none', label: 'No internship' }, { value: 'internship', label: 'Internship' }, { value: '0-1', label: 'Under 1 year' }, { value: '1-2', label: '1–2 years' }]} />
            <Hint>{user.experience}, per your resume.</Hint>
          </div>
          <div>
            <Label htmlFor="pf-loc">Location</Label>
            <Input id="pf-loc" value={p.location} onChange={e => set('location', e.target.value)} />
          </div>
          <div>
            <Label htmlFor="pf-reloc">Open to relocating</Label>
            <Select id="pf-reloc" value={p.openToRelocate ? 'yes' : 'no'} onChange={e => set('openToRelocate', e.target.value === 'yes')}>
              <option value="yes">Yes, anywhere in India</option>
              <option value="no">No, Pune only</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="pf-li">LinkedIn</Label>
            <Input id="pf-li" value={p.linkedin} onChange={e => set('linkedin', e.target.value)} />
          </div>
          <div>
            <Label htmlFor="pf-gh">GitHub</Label>
            <Input id="pf-gh" value={p.github} onChange={e => set('github', e.target.value)} />
          </div>
        </div>
        <div className="mt-5"><SaveButton dirty={dirty} onSave={() => setDirty(false)} /></div>
      </Block>
    </div>
  )
}

export function AccountSection() {
  const [sessions, setSessions] = useState(sessionSeed)
  const [google, setGoogle] = useState(signInMethods.google.connected)
  const [pwOpen, setPwOpen] = useState(false)
  const [pwDone, setPwDone] = useState(false)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [emailEdit, setEmailEdit] = useState(false)
  const [emailSent, setEmailSent] = useState<string | null>(null)
  const [email, setEmail] = useState(user.email)
  const [outAll, setOutAll] = useState(false)
  const pwOk = pw.current.length > 0 && pw.next.length >= 10 && pw.next === pw.confirm

  return (
    <div>
      <Block title="Email" description="Reports, receipts and sign-in links go here.">
        {!emailEdit ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm">{user.email}</span>
            <Badge tone="good">Verified</Badge>
            <Button size="sm" variant="link" onClick={() => setEmailEdit(true)}>Change</Button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-2 max-w-md">
            <Input aria-label="New email" value={email} onChange={e => setEmail(e.target.value)} />
            <Button size="sm" variant="primary" className="h-9" onClick={() => { setEmailSent(email); setEmailEdit(false) }}>Send link</Button>
          </div>
        )}
        {emailSent && <Note tone="info">Verification link sent to {emailSent}. Your email changes after you click it; until then we keep using {user.email}.</Note>}
      </Block>

      <Block title="Password" description={`Last changed ${signInMethods.passwordChanged}.`}>
        <Button size="sm" onClick={() => setPwOpen(true)}>Change password</Button>
        {pwDone && <Note>Password updated. Other devices stay signed in unless you sign them out below.</Note>}
      </Block>

      <Block title="Connected accounts" description="Sign in with Google instead of a password.">
        <div className="flex flex-wrap items-center justify-between gap-3 border border-line rounded-sm px-3.5 py-3 max-w-xl">
          <div>
            <div className="text-sm font-medium">Google</div>
            <div className="text-[13px] text-ink-3">{google ? `${signInMethods.google.email} · since ${signInMethods.google.since}` : 'Not connected'}</div>
          </div>
          <Button size="sm" variant={google ? 'ghost' : 'secondary'} onClick={() => setGoogle(g => !g)}>{google ? 'Disconnect' : 'Connect'}</Button>
        </div>
        {!google && <Hint>You still have a password set, so you will not be locked out.</Hint>}
      </Block>

      <Block title="Where you're signed in" description="Sign out of a device you don't recognise, then change your password.">
        <ul className="border border-line rounded-sm divide-y divide-line">
          {sessions.map(s => {
            const Icon = s.device.includes('iPhone') ? Smartphone : Monitor
            return (
              <li key={s.id} className="flex items-center gap-3 px-3.5 py-3">
                <Icon size={16} strokeWidth={1.75} className="text-ink-3 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm flex flex-wrap items-center gap-2">{s.device}{s.current && <Badge tone="good">This device</Badge>}</div>
                  <div className="text-[12.5px] text-ink-3 font-mono">{s.where} · {s.ip} · {s.last}</div>
                </div>
                {!s.current && <Button size="sm" variant="ghost" onClick={() => setSessions(x => x.filter(y => y.id !== s.id))}>Sign out</Button>}
              </li>
            )
          })}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button size="sm" variant="danger" disabled={sessions.length === 1} onClick={() => { setSessions(x => x.filter(y => y.current)); setOutAll(true) }}>
            Sign out everywhere else
          </Button>
          {outAll && <span className="text-[13px] text-ink-3">Done. Only this browser is signed in.</span>}
        </div>
      </Block>

      <Dialog open={pwOpen} onClose={() => setPwOpen(false)} title="Change password"
        footer={<>
          <Button size="sm" variant="ghost" onClick={() => setPwOpen(false)}>Cancel</Button>
          <Button size="sm" variant="primary" disabled={!pwOk} onClick={() => { setPwOpen(false); setPwDone(true); setPw({ current: '', next: '', confirm: '' }) }}>Update password</Button>
        </>}>
        <div className="space-y-3.5">
          <div><Label htmlFor="pw-c">Current password</Label><Input id="pw-c" type="password" value={pw.current} onChange={e => setPw({ ...pw, current: e.target.value })} /></div>
          <div>
            <Label htmlFor="pw-n">New password</Label><Input id="pw-n" type="password" value={pw.next} onChange={e => setPw({ ...pw, next: e.target.value })} />
            <Hint>At least 10 characters. {pw.next.length > 0 && <span className="font-mono">{pw.next.length}/10</span>}</Hint>
          </div>
          <div>
            <Label htmlFor="pw-r">Repeat new password</Label><Input id="pw-r" type="password" value={pw.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} />
            {pw.confirm.length > 0 && pw.confirm !== pw.next && <p className="mt-1.5 text-[12.5px] text-bad">Doesn't match the new password.</p>}
          </div>
        </div>
      </Dialog>
    </div>
  )
}

/** Small feedback form shown at the bottom of every settings section. */
export function FeedbackForm() {
  const [kind, setKind] = useState<'bug' | 'idea' | 'question'>('idea')
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)
  if (sent) {
    return (
      <div className="text-[13.5px] text-ink-2">
        Thanks. We read every message and reply from help@mocklingo.app.
        <Button size="sm" variant="link" className="ml-2" onClick={() => { setSent(false); setText('') }}>Send another</Button>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      <Segmented size="sm" value={kind} onChange={setKind}
        options={[{ value: 'idea', label: 'Idea' }, { value: 'bug', label: 'Something broke' }, { value: 'question', label: 'Question' }]} />
      <Textarea aria-label="Feedback" className="min-h-20" value={text} onChange={e => setText(e.target.value)}
        placeholder={kind === 'bug' ? 'What did you do, what happened, what did you expect?' : kind === 'idea' ? 'e.g. Let me retry a single question from a report without starting a full interview.' : 'Ask anything about your account or reports.'} />
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12.5px] text-ink-3">We attach your browser version and the page you were on. Nothing else.</span>
        <Button size="sm" disabled={text.trim().length < 5} onClick={() => setSent(true)}>Send</Button>
      </div>
    </div>
  )
}
