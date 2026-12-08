import { useState, type FormEvent } from 'react'
import { useAuth, authErrorMessage, passwordRules as rules } from '@/lib/auth'
import { authApi } from '@/lib/api'
import { Link, useNavigate } from 'react-router-dom'
import { Check, LoaderCircle, Minus } from 'lucide-react'
import { Button, Input } from '@/components/ui/primitives'
import { AuthShell, emailOk, Field, GoogleButton, invalidCls, OrDivider, PasswordInput } from '@/components/marketing/auth'
import { cn } from '@/lib/cn'

export default function Signup() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [consent, setConsent] = useState(false)
  const [tried, setTried] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const { signup, providers } = useAuth()

  const show = (k: string) => tried || touched[k]
  const passed = rules.map(r => r.test(password, email))
  const pwOk = passed.every(Boolean)
  const errors = {
    name: show('name') && name.trim().length < 2 ? 'Enter your name as it appears on your resume.' : undefined,
    email: show('email') && !emailOk(email) ? (email ? 'That does not look like an email address.' : 'We need an email to send your reports to.') : undefined,
    password: tried && !pwOk ? 'The password does not meet the rules below yet.' : undefined,
    consent: tried && !consent ? 'You need to accept the terms to create an account.' : undefined,
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (name.trim().length < 2 || !emailOk(email) || !pwOk || !consent) return
    setSubmitting(true)
    setServerError(null)
    signup(email.trim(), password, name.trim())
      .then(() => navigate('/onboarding'))
      .catch((err) => { setServerError(authErrorMessage(err)); setSubmitting(false) })
  }

  return (
    <AuthShell
      footer={<>Have an account? <Link to="/login" className="text-ink underline underline-offset-4 decoration-line-2 hover:decoration-ink">Log in</Link></>}
      aside={<SignupAside />}
    >
      <h1 className="text-[32px] leading-tight font-bold">Create your account</h1>
      <p className="mt-1.5 text-[14px] text-ink-3">Free plan, 3 interviews a month. No card.</p>

      <div className="mt-8" />
      {providers.google && <><GoogleButton onClick={() => { window.location.href = authApi.googleStartUrl() }}>Sign up with Google</GoogleButton><OrDivider /></>}

      <form onSubmit={submit} noValidate className="space-y-4">
        {serverError && <div role="alert" className="flex gap-2.5 rounded-sm border border-bad/30 bg-bad-soft px-3.5 py-3 text-[13.5px] text-bad">{serverError}</div>}
        <Field label="Full name" error={errors.name}>
          {(id, d) => (
            <Input id={id} aria-describedby={d} autoComplete="name" placeholder="Ananya Kulkarni" value={name}
              onChange={e => setName(e.target.value)} onBlur={() => setTouched(t => ({ ...t, name: true }))}
              aria-invalid={!!errors.name || undefined} className={cn('h-10', errors.name && invalidCls)} />
          )}
        </Field>
        <Field label="Email" error={errors.email} hint="College or personal. You can change it later.">
          {(id, d) => (
            <Input id={id} aria-describedby={d} type="email" autoComplete="email" placeholder="you@college.edu.in" value={email}
              onChange={e => setEmail(e.target.value)} onBlur={() => setTouched(t => ({ ...t, email: true }))}
              aria-invalid={!!errors.email || undefined} className={cn('h-10', errors.email && invalidCls)} />
          )}
        </Field>
        <Field label="Password" error={errors.password}>
          {(id, d) => (
            <PasswordInput id={id} aria-describedby={`${d ?? ''} pw-rules`} autoComplete="new-password" value={password} invalid={!!errors.password}
              onChange={e => setPassword(e.target.value)} onBlur={() => setTouched(t => ({ ...t, password: true }))} />
          )}
        </Field>
        <ul id="pw-rules" className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 -mt-1 text-[12.5px]" aria-label="Password rules">
          {rules.map((r, i) => (
            <li key={r.id} className={cn('flex items-center gap-1.5', passed[i] ? 'text-good' : 'text-ink-3')}>
              {passed[i] ? <Check size={13} strokeWidth={2} aria-hidden /> : <Minus size={13} strokeWidth={1.75} aria-hidden />}
              {r.label}
              <span className="sr-only">{passed[i] ? '(met)' : '(not met)'}</span>
            </li>
          ))}
        </ul>

        <div className="pt-1">
          <label className="flex items-start gap-2.5 cursor-pointer text-[13.5px] text-ink-2">
            <input type="checkbox" className="mt-0.5 size-4 accent-ink shrink-0" checked={consent} onChange={e => setConsent(e.target.checked)}
              aria-invalid={!!errors.consent || undefined} aria-describedby={errors.consent ? 'consent-err' : undefined} />
            <span>
              I agree to the <Link to="/terms" className="text-ink underline underline-offset-2">terms</Link> and have read the{' '}
              <Link to="/privacy" className="text-ink underline underline-offset-2">privacy notice</Link>. Audio is not stored.
            </span>
          </label>
          {errors.consent && <p id="consent-err" className="mt-1.5 ml-6.5 text-[12.5px] text-bad">{errors.consent}</p>}
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
          {submitting ? <><LoaderCircle size={16} strokeWidth={1.75} className="animate-spin" /> Creating account</> : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  )
}

function SignupAside() {
  const next = [
    { t: '2 min', d: 'Tell us your year, target role and placement timeline.' },
    { t: '1 min', d: 'Upload your resume. We pull out projects, skills and every claim worth asking about.' },
    { t: '20 min', d: 'Your first spoken interview, built from that resume. Text fallback if you have no mic.' },
    { t: 'After', d: 'A report that quotes your answers, and notes on what was missing.' },
  ]
  return (
    <div className="max-w-[400px]">
      <div className="text-[13px] text-paper/70">What happens next</div>
      <ol className="mt-5 border-t border-paper/20">
        {next.map(n => (
          <li key={n.d} className="grid grid-cols-[64px_1fr] gap-3 py-4 border-b border-paper/20 text-[14px]">
            <span className="font-mono text-[12px] text-paper/70 pt-0.5">{n.t}</span>
            <span className="text-paper/90 leading-relaxed">{n.d}</span>
          </li>
        ))}
      </ol>
      <p className="mt-8 font-serif italic text-[22px] leading-snug text-mark">
        “Of 2,300 pages, how many came out searchable, and how did you check?”
      </p>
      <p className="mt-2 text-[13px] text-paper/70">A typical first follow-up. Yours will be about your own project.</p>
    </div>
  )
}
