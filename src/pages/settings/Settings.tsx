import { useState, type ComponentType, type ReactNode } from 'react'
import { NavLink, Navigate, useNavigate, useParams } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { Badge, Button, Callout, Dialog, Input, Label, PageHeader, Select, Toggle } from '@/components/ui/primitives'
import { Block, Note, inr } from '@/components/settings/kit'
import { Async, ErrorNote } from '@/components/app/kit'
import { UsageRule, useUsage } from '@/lib/usage'
import { api, errorMessage, fmtDate, fmtLimit, type ExperienceLevel, type Preferences, type Profile } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { useApi } from '@/lib/useApi'
import { cn } from '@/lib/cn'

const sections = [
  { id: 'profile', label: 'Profile', hint: 'Used to pitch questions and ATS checks' },
  { id: 'account', label: 'Account & security', hint: 'Password and signed-in devices' },
  { id: 'interview', label: 'Interview defaults', hint: 'Voice and recording' },
  { id: 'privacy', label: 'Privacy & data', hint: 'Export or delete your data' },
  { id: 'billing', label: 'Plan & billing', hint: 'Usage this month' },
] as const
type SectionId = (typeof sections)[number]['id']

/** Small helper for one async action with busy/error/done state. */
function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [done, setDone] = useState<string | null>(null)
  async function run(fn: () => Promise<string | void>) {
    setBusy(true); setError(null); setDone(null)
    try { const msg = await fn(); if (msg) setDone(msg) } catch (e) { setError(e) } finally { setBusy(false) }
  }
  return { busy, error, done, run }
}

function Result({ a }: { a: ReturnType<typeof useAction> }) {
  return <>{a.error != null && <p role="alert" className="mt-2 text-[13px] text-bad">{errorMessage(a.error)}</p>}{a.done && <Note>{a.done}</Note>}</>
}

function ProfileSection() {
  const { user, profile, setProfile } = useAuth()
  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [targetRole, setTargetRole] = useState(profile?.targetRole ?? '')
  const [year, setYear] = useState(profile?.graduationYear ? String(profile.graduationYear) : '')
  const [level, setLevel] = useState<ExperienceLevel | ''>(profile?.experienceLevel ?? '')
  const a = useAction()
  const save = () => a.run(async () => {
    const r = await api.patch<{ profile: Profile }>('/profile', { fullName: fullName.trim() || null, targetRole: targetRole.trim() || null, graduationYear: year ? Number(year) : null, experienceLevel: level || null })
    setProfile(r.profile)
    return 'Saved'
  })
  return (
    <Block title="Your details" description={`Signed in as ${user?.email}`}>
      <div className="grid sm:grid-cols-2 gap-4 max-w-xl">
        <div><Label htmlFor="s-name">Full name</Label><Input id="s-name" value={fullName} onChange={e => setFullName(e.target.value)} /></div>
        <div><Label htmlFor="s-role">Target role</Label><Input id="s-role" value={targetRole} onChange={e => setTargetRole(e.target.value)} /></div>
        <div><Label htmlFor="s-year">Graduation year</Label><Input id="s-year" inputMode="numeric" value={year} onChange={e => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} /></div>
        <div><Label htmlFor="s-level">Experience</Label><Select id="s-level" value={level} onChange={e => setLevel(e.target.value as ExperienceLevel)}>
          <option value="">Not set</option>{['student', 'fresher', '0-1', '1-3', '3+'].map(l => <option key={l} value={l}>{l}</option>)}</Select></div>
      </div>
      <div className="mt-4"><Button variant="primary" size="sm" onClick={save} disabled={a.busy}>Save changes</Button></div>
      <Result a={a} />
    </Block>
  )
}

interface SessionRow { id: string; userAgent: string | null; ip: string | null; createdAt: string; lastSeenAt: string; current: boolean }
function AccountSection() {
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const a = useAction()
  const sessions = useApi<{ sessions: SessionRow[] }>('/auth/sessions')
  const change = () => a.run(async () => { await api.post('/auth/password', { currentPassword: cur, newPassword: next }); setCur(''); setNext(''); await sessions.reload(); return 'Password changed. Other devices were signed out.' })
  const revokeAll = useAction()
  const signOutOthers = () => revokeAll.run(async () => { const r = await api.post<{ revoked: number }>('/auth/sessions/revoke-all', {}); await sessions.reload(); return r.revoked ? `Signed out of ${r.revoked} other device${r.revoked === 1 ? '' : 's'}.` : 'No other devices were signed in.' })
  return (
    <>
      <Block title="Password" description="At least 8 characters. Changing it signs out every other device.">
        <div className="grid sm:grid-cols-2 gap-4 max-w-xl">
          <div><Label htmlFor="pw-cur">Current password</Label><Input id="pw-cur" type="password" autoComplete="current-password" value={cur} onChange={e => setCur(e.target.value)} /></div>
          <div><Label htmlFor="pw-new">New password</Label><Input id="pw-new" type="password" autoComplete="new-password" value={next} onChange={e => setNext(e.target.value)} /></div>
        </div>
        <div className="mt-4"><Button size="sm" variant="primary" onClick={change} disabled={a.busy || !cur || next.length < 8}>Change password</Button></div>
        <Result a={a} />
      </Block>
      <Block title="Signed-in devices">
        <Async loading={sessions.loading} error={sessions.error}>
          <ul className="divide-y divide-line border border-line rounded-sm">
            {(sessions.data?.sessions ?? []).map(s => (
              <li key={s.id} className="px-3 py-2.5 text-[13px] flex items-center gap-3">
                <span className="flex-1 min-w-0 truncate">{s.userAgent ?? 'Unknown device'} <span className="text-ink-3">· last seen {fmtDate(s.lastSeenAt)}</span></span>
                {s.current ? <Badge tone="good">This device</Badge> : <Button size="sm" variant="ghost" onClick={() => api.del(`/auth/sessions/${s.id}`).then(sessions.reload)}>Sign out</Button>}
              </li>
            ))}
          </ul>
        </Async>
        <div className="mt-4"><Button size="sm" variant="secondary" onClick={signOutOthers} disabled={revokeAll.busy}>Sign out of all other devices</Button></div>
        <Result a={revokeAll} />
      </Block>
    </>
  )
}

function usePrefs() {
  const { profile, setProfile } = useAuth()
  const [error, setError] = useState<unknown>(null)
  const update = async (p: Partial<Preferences>) => {
    setError(null)
    try { setProfile((await api.patch<{ profile: Profile }>('/profile', { preferences: p })).profile) } catch (e) { setError(e) }
  }
  return { prefs: profile?.preferences, update, error }
}

function InterviewSection() {
  const { prefs, update, error } = usePrefs()
  if (!prefs) return null
  return (
    <Block title="Defaults" description="Apply to interviews you start from now on.">
      <div className="space-y-4">
        <Toggle checked={prefs.voiceFirst} onChange={v => update({ voiceFirst: v })} label="Voice first" description="Speak questions aloud and answer by voice where the browser supports it." />
        <Toggle checked={prefs.recordingDefault === 'on'} onChange={v => update({ recordingDefault: v ? 'on' : 'off' })} label="Record sessions by default" description="Off by default. Transcripts are always kept until you delete them." />
        <Toggle checked={prefs.emailNotifications} onChange={v => update({ emailNotifications: v })} label="Email notifications" description="Stored now; Mocklingo does not send email yet." />
      </div>
      <ErrorNote error={error} className="mt-3" />
    </Block>
  )
}

function PrivacySection() {
  const { prefs, update, error } = usePrefs()
  const { logout } = useAuth()
  const nav = useNavigate()
  const a = useAction()
  const [delOpen, setDelOpen] = useState(false)
  const [pw, setPw] = useState('')
  const del = useAction()

  const exportData = () => a.run(async () => {
    const res = await fetch(api.url('/privacy/export'), { credentials: 'include' })
    if (!res.ok) throw new Error(`Export failed (${res.status})`)
    const url = URL.createObjectURL(await res.blob())
    const link = document.createElement('a')
    link.href = url; link.download = `mocklingo-export-${new Date().toISOString().slice(0, 10)}.json`; link.click()
    URL.revokeObjectURL(url)
    return 'Export downloaded.'
  })
  const deleteAccount = () => del.run(async () => {
    const r = await api.del<{ message: string }>('/privacy/account', { password: pw })
    alert(r.message)
    await logout(); nav('/')
  })

  return (
    <>
      {prefs && (
        <Block title="Retention" description="How long transcripts and reports are kept.">
          <Select className="max-w-xs" value={String(prefs.retentionDays)} onChange={e => update({ retentionDays: (e.target.value === 'until deleted' ? 'until deleted' : Number(e.target.value)) as Preferences['retentionDays'] })}>
            <option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="until deleted">Until I delete them</option>
          </Select>
          <div className="mt-4"><Toggle checked={prefs.allowAnonymisedTranscripts} onChange={v => update({ allowAnonymisedTranscripts: v })} label="Allow anonymised transcripts to improve questions" description="Off by default." /></div>
          <ErrorNote error={error} className="mt-3" />
        </Block>
      )}
      <Block title="Your data" description="Download everything we hold, or delete parts of it.">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={exportData} disabled={a.busy}>Export my data (JSON)</Button>
          <Button size="sm" variant="danger" disabled={a.busy} onClick={() => confirm('Delete all resumes and their files?') && a.run(async () => { const r = await api.del<{ deleted: number }>('/privacy/resumes'); return `Deleted ${r.deleted} resume(s).` })}>Delete all resumes</Button>
          <Button size="sm" variant="danger" disabled={a.busy} onClick={() => confirm('Delete all interview transcripts?') && a.run(async () => { const r = await api.del<{ deletedTurns: number }>('/privacy/transcripts'); return `Deleted ${r.deletedTurns} transcript turn(s).` })}>Delete transcripts</Button>
        </div>
        <Result a={a} />
      </Block>
      <Block title="Delete account" description="Your account is scheduled for deletion. Signing in again before the date shown cancels it.">
        <Button size="sm" variant="danger" onClick={() => setDelOpen(true)}>Delete my account</Button>
      </Block>
      <Dialog open={delOpen} onClose={() => setDelOpen(false)} title="Delete your account?"
        footer={<><Button onClick={() => setDelOpen(false)}>Cancel</Button><Button variant="danger" onClick={deleteAccount} disabled={!pw || del.busy}>{del.busy && <LoaderCircle size={14} className="animate-spin" />}Delete account</Button></>}>
        <Label htmlFor="del-pw">Confirm with your password</Label>
        <Input id="del-pw" type="password" value={pw} onChange={e => setPw(e.target.value)} />
        <Result a={del} />
      </Dialog>
    </>
  )
}

interface Plans { prices: { proMonthly: number; proYearly: number; placementPass: number; placementPassMonths: number; packs: { id: string; interviews: number; price: number }[] } }
function BillingSection() {
  const usage = useUsage()
  const plans = useApi<Plans>('/billing/plans')
  const a = useAction()
  const buy = (product: string) => a.run(async () => { await api.post('/billing/checkout', { product }) })
  const u = usage.data
  const p = plans.data?.prices
  const row = (label: string, l: { used: number; limit: number | 'unlimited' }) => <li className="flex justify-between py-2 text-[13.5px]"><span>{label}</span><span className="font-mono">{l.used} / {fmtLimit(l.limit)}</span></li>
  return (
    <>
      <Block title="Usage this month" description={u ? `Since ${fmtDate(u.periodStart)}` : undefined}>
        <Async loading={usage.loading} error={usage.error}>
          {u && <><div className="mb-2"><Badge tone="signal">{u.tier}</Badge></div>
            <ul className="divide-y divide-line max-w-md">{row('Interviews', u.interviews)}{row('Resume analyses', u.resumeAnalyses)}{row('JD matches', u.jdMatches)}{row('Resume versions kept', u.resumeVersions)}</ul>
            <UsageRule usage={u} className="mt-2 max-w-md" /></>}
        </Async>
      </Block>
      <Block title="Upgrade">
        {a.error != null && <Callout tone="warn" className="mb-3" title="Payments aren't enabled yet">Checkout is not connected to a payment provider in this build. Nothing was charged.</Callout>}
        {p && (
          <div className="grid sm:grid-cols-3 gap-3">
            {([['proMonthly', 'Pro monthly', inr(p.proMonthly) + '/mo'], ['proYearly', 'Pro yearly', inr(p.proYearly) + '/yr'], ['placementPass', 'Placement Pass', `${inr(p.placementPass)} · ${p.placementPassMonths} months`]] as const).map(([id, label, price]) => (
              <div key={id} className="border border-line rounded-sm p-3"><div className="font-medium text-[14px]">{label}</div><div className="text-[13px] text-ink-3 mt-0.5">{price}</div>
                <Button size="sm" className="mt-3" onClick={() => buy(id)} disabled={a.busy}>Choose</Button></div>
            ))}
          </div>
        )}
      </Block>
    </>
  )
}

const views: Record<SectionId, ComponentType> = { profile: ProfileSection, account: AccountSection, interview: InterviewSection, privacy: PrivacySection, billing: BillingSection }

export default function Settings() {
  const { section } = useParams()
  const navigate = useNavigate()
  const current = sections.find(s => s.id === section)
  if (!current) return <Navigate to="/app/settings/profile" replace />
  const View = views[current.id]
  return (
    <div>
      <PageHeader title="Settings" />
      <div className="grid grid-cols-1 lg:grid-cols-[13rem_minmax(0,1fr)] gap-6 lg:gap-10">
        <div className="lg:hidden">
          <label htmlFor="settings-nav" className="sr-only">Settings section</label>
          <Select id="settings-nav" value={current.id} onChange={e => navigate(`/app/settings/${e.target.value}`)}>
            {sections.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </Select>
        </div>
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-20 space-y-px">
            {sections.map(s => (
              <li key={s.id}>
                <NavLink to={`/app/settings/${s.id}`} className={({ isActive }) => cn('block px-2.5 py-1.5 rounded-sm text-[13.5px] transition-colors',
                  isActive ? 'bg-surface text-ink font-medium shadow-[0_0_0_1px_var(--color-line)]' : 'text-ink-2 hover:text-ink hover:bg-paper-2')}>{s.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          <SectionTitle label={current.label} hint={current.hint} />
          <View />
        </div>
      </div>
    </div>
  )
}

function SectionTitle({ label, hint }: { label: string; hint: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
      <h2 className="text-[17px] font-semibold">{label}</h2><span className="hidden sm:block text-[13px] text-ink-3">{hint}</span>
    </div>
  )
}
