import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, nextPath, authErrorMessage, oauthErrors } from '@/lib/auth'
import { ApiError, authApi } from '@/lib/api'
import { CircleAlert, LoaderCircle } from 'lucide-react'
import { Button, Input } from '@/components/ui/primitives'
import { AuthShell, emailOk, Field, GoogleButton, invalidCls, OrDivider, PasswordInput } from '@/components/marketing/auth'
import { cn } from '@/lib/cn'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState({ email: false, password: false })
  const [submitting, setSubmitting] = useState(false)
  const [failures, setFailures] = useState(0)
  const [otherError, setOtherError] = useState<string | null>(null)
  const { login, providers } = useAuth()
  const { search } = useLocation()
  const oauthCode = new URLSearchParams(search).get('error')
  const oauthError = oauthCode ? (oauthErrors[oauthCode] ?? 'Sign-in did not complete. Please try again.') : null
  const google = () => { window.location.href = authApi.googleStartUrl(nextPath(search)) }

  const emailErr = touched.email && !emailOk(email) ? (email ? 'That does not look like an email address.' : 'Enter the email you signed up with.') : undefined
  const pwErr = touched.password && password.length < 1 ? 'Enter your password.' : undefined

  function submit(e: FormEvent) {
    e.preventDefault()
    setTouched({ email: true, password: true })
    if (!emailOk(email) || password.length < 1) return
    setSubmitting(true)
    setOtherError(null)
    login(email.trim(), password)
      .then(() => navigate(nextPath(search), { replace: true }))
      .catch((err) => {
        setSubmitting(false)
        if (err instanceof ApiError && err.code === 'invalid_credentials') { setFailures(f => f + 1); setPassword(''); setTouched(t => ({ ...t, password: false })) }
        else setOtherError(authErrorMessage(err))
      })
  }

  return (
    <AuthShell footer={<>New here? <Link to="/signup" className="text-ink underline underline-offset-4 decoration-line-2 hover:decoration-ink">Create an account</Link></>}>
      <h1 className="text-[32px] leading-tight font-bold">Log in</h1>
      <p className="mt-1.5 text-[14px] text-ink-3">Your reports and learning plan are where you left them.</p>

      <div className="mt-8" />
      {new URLSearchParams(search).get('reset') && !failures && <div role="status" className="mb-5 rounded-sm border border-good/30 bg-good-soft px-3.5 py-3 text-[13.5px] text-good">Password updated. Log in with your new password.</div>}
      {oauthError && !otherError && <div role="alert" className="mb-5 rounded-sm border border-bad/30 bg-bad-soft px-3.5 py-3 text-[13.5px] text-bad">{oauthError}</div>}
      {otherError && <div role="alert" className="mb-5 rounded-sm border border-bad/30 bg-bad-soft px-3.5 py-3 text-[13.5px] text-bad">{otherError}</div>}

      {failures > 0 && (
        <div role="alert" className="mb-5 flex gap-2.5 rounded-sm border border-bad/30 bg-bad-soft px-3.5 py-3 text-[13.5px] text-bad">
          <CircleAlert size={16} strokeWidth={1.75} className="shrink-0 mt-0.5" />
          <div>
            <div className="font-medium">Email or password is incorrect.</div>
            <div className="mt-0.5 text-ink-2">
              {failures >= 3
                ? <>Still not right after three tries. <Link to="/forgot-password" className="underline underline-offset-2">Reset your password</Link>.</>
                : <>Check caps lock, or <Link to="/forgot-password" className="underline underline-offset-2">reset it</Link>.</>}
            </div>
          </div>
        </div>
      )}

      {providers.google && <><GoogleButton onClick={google} /><OrDivider /></>}

      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Email" error={emailErr}>
          {(id, d) => (
            <Input id={id} aria-describedby={d} type="email" autoComplete="email" value={email} aria-invalid={!!emailErr || undefined}
              onChange={e => setEmail(e.target.value)} onBlur={() => setTouched(t => ({ ...t, email: true }))}
              className={cn('h-10', emailErr && invalidCls)} />
          )}
        </Field>
        <Field label="Password" error={pwErr}
          right={<Link to="/forgot-password" className="text-[12.5px] text-ink-3 hover:text-ink underline underline-offset-4 decoration-line-2">Forgot password?</Link>}>
          {(id, d) => (
            <PasswordInput id={id} aria-describedby={d} autoComplete="current-password" value={password} invalid={!!pwErr || failures > 0}
              onChange={e => setPassword(e.target.value)} onBlur={() => setTouched(t => ({ ...t, password: true }))} />
          )}
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
          {submitting ? <><LoaderCircle size={16} strokeWidth={1.75} className="animate-spin" /> Checking</> : 'Log in'}
        </Button>
      </form>
    </AuthShell>
  )
}
