import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, LoaderCircle } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Button, Hint, Input, Label, Panel, Select, Textarea } from '@/components/ui/primitives'
import { FileDrop } from '@/components/resume/FileDrop'
import { ErrorNote } from '@/components/app/kit'
import { api, type ExperienceLevel, type JD, type Profile, type Resume } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/cn'

const steps = ['Profile', 'Resume', 'Job description'] as const
const levels: { id: ExperienceLevel; label: string }[] = [
  { id: 'student', label: 'Student' }, { id: 'fresher', label: 'Fresher' }, { id: '0-1', label: '0–1 years' }, { id: '1-3', label: '1–3 years' }, { id: '3+', label: '3+ years' },
]

/** Three short steps; resume and JD are optional. Everything is saved to the API as you go. */
export default function Onboarding() {
  const nav = useNavigate()
  const { profile, setProfile } = useAuth()
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const [fullName, setFullName] = useState(profile?.fullName ?? '')
  const [targetRole, setTargetRole] = useState(profile?.targetRole ?? '')
  const [gradYear, setGradYear] = useState(profile?.graduationYear ? String(profile.graduationYear) : '')
  const [level, setLevel] = useState<ExperienceLevel | ''>(profile?.experienceLevel ?? '')
  const [resume, setResume] = useState<Resume | null>(null)
  const [jdText, setJdText] = useState('')
  const [jdTitle, setJdTitle] = useState('')

  async function run(fn: () => Promise<void>) {
    setBusy(true); setError(null)
    try { await fn() } catch (e) { setError(e) } finally { setBusy(false) }
  }

  const saveProfile = () => run(async () => {
    const r = await api.patch<{ profile: Profile }>('/profile', {
      fullName: fullName.trim() || null, targetRole: targetRole.trim() || null,
      graduationYear: gradYear ? Number(gradYear) : null, experienceLevel: level || null,
    })
    setProfile(r.profile)
    setStep(1)
  })

  const upload = (file: File) => run(async () => {
    const fd = new FormData()
    fd.append('file', file)
    const r = await api.upload<{ resume: Resume }>('/resumes', fd)
    setResume(r.resume)
  })

  const saveJD = () => run(async () => {
    const r = await api.post<{ jd: JD }>('/jd', { text: jdText, title: jdTitle.trim() || undefined })
    nav(`/app/jobs/${r.jd.id}`)
  })

  return (
    <div className="min-h-dvh bg-paper">
      <header className="h-14 flex items-center px-5 border-b border-line"><Logo to="/app" />
        <button onClick={() => nav('/app')} className="ml-auto text-[13px] text-ink-3 hover:text-ink">Skip for now</button>
      </header>
      <main className="mx-auto max-w-[620px] px-5 py-10">
        <ol className="flex gap-4 mb-8 text-[13px]" aria-label="Steps">
          {steps.map((s, i) => (
            <li key={s} className={cn('flex items-center gap-1.5', i === step ? 'text-ink font-medium' : 'text-ink-3')}>
              <span className={cn('size-5 rounded-full grid place-items-center border text-[11px]', i < step ? 'bg-ink text-paper border-ink' : 'border-line-2')}>{i < step ? <Check size={12} /> : i + 1}</span>{s}
            </li>
          ))}
        </ol>
        <ErrorNote error={error} className="mb-5" />

        {step === 0 && (
          <Panel className="p-6 space-y-4">
            <h1 className="text-[22px] font-semibold">About you</h1>
            <div><Label htmlFor="ob-name">Full name</Label><Input id="ob-name" className="h-10" value={fullName} onChange={e => setFullName(e.target.value)} /></div>
            <div><Label htmlFor="ob-role">Target role</Label><Input id="ob-role" className="h-10" placeholder="e.g. Backend Engineer" value={targetRole} onChange={e => setTargetRole(e.target.value)} />
              <Hint>Used for ATS keyword checks and to pitch interview questions.</Hint></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label htmlFor="ob-year">Graduation year</Label><Input id="ob-year" className="h-10" inputMode="numeric" placeholder="2026" value={gradYear} onChange={e => setGradYear(e.target.value.replace(/\D/g, '').slice(0, 4))} /></div>
              <div><Label htmlFor="ob-level">Experience</Label>
                <Select id="ob-level" className="h-10" value={level} onChange={e => setLevel(e.target.value as ExperienceLevel)}>
                  <option value="">Select</option>{levels.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
                </Select></div>
            </div>
            <div className="flex justify-end"><Button variant="primary" onClick={saveProfile} disabled={busy}>{busy && <LoaderCircle size={14} className="animate-spin" />}Save and continue</Button></div>
          </Panel>
        )}

        {step === 1 && (
          <Panel className="p-6 space-y-4">
            <h1 className="text-[22px] font-semibold">Upload your resume <span className="text-ink-3 text-[15px] font-normal">(optional)</span></h1>
            <p className="text-[14px] text-ink-2">PDF, DOCX or TXT, up to 2 MB. We parse it for skills and projects so interview questions are about your own work.</p>
            {resume ? (
              <div className="rounded-sm border border-line px-4 py-3 text-[14px]" data-testid="onboarding-resume">
                <div className="font-medium">{resume.originalFilename} uploaded</div>
                <div className="text-ink-3 text-[13px] mt-1">ATS score {resume.ats.score} · {resume.parsed.skills.length} skills found{resume.parsed.skills.length ? `: ${resume.parsed.skills.slice(0, 8).join(', ')}` : ''}</div>
              </div>
            ) : busy ? <div className="flex items-center gap-2 text-[13px] text-ink-3"><LoaderCircle size={14} className="animate-spin" /> Uploading and parsing…</div>
              : <FileDrop accept=".pdf,.docx,.txt" hint="PDF, DOCX or TXT · max 2 MB" onFile={upload} />}
            <div className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(0)}>Back</Button>
              <Button variant="primary" onClick={() => setStep(2)} disabled={busy}>{resume ? 'Continue' : 'Skip this step'}</Button>
            </div>
          </Panel>
        )}

        {step === 2 && (
          <Panel className="p-6 space-y-4">
            <h1 className="text-[22px] font-semibold">Add a job description <span className="text-ink-3 text-[15px] font-normal">(optional)</span></h1>
            <p className="text-[14px] text-ink-2">Paste a JD you are applying to. We extract required and preferred skills and match them against your resume.</p>
            <div><Label htmlFor="ob-jdtitle">Title (optional)</Label><Input id="ob-jdtitle" className="h-10" value={jdTitle} onChange={e => setJdTitle(e.target.value)} /></div>
            <div><Label htmlFor="ob-jd">Job description</Label><Textarea id="ob-jd" rows={10} value={jdText} onChange={e => setJdText(e.target.value)} placeholder="Paste the full text (at least 80 characters)" />
              <Hint>{jdText.length} characters{jdText.length > 0 && jdText.length < 80 ? ' · needs at least 80' : ''}</Hint></div>
            <div className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
              <div className="flex gap-2">
                <Button onClick={() => nav('/app')}>Finish without a JD</Button>
                <Button variant="primary" onClick={saveJD} disabled={busy || jdText.trim().length < 80}>{busy && <LoaderCircle size={14} className="animate-spin" />}Save JD and see match</Button>
              </div>
            </div>
          </Panel>
        )}
      </main>
    </div>
  )
}
