import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, LoaderCircle, Minus } from 'lucide-react'
import { AuthShell, Field, PasswordInput } from '@/components/marketing/auth'
import { Button, Callout } from '@/components/ui/primitives'
import { ApiError, authApi } from '@/lib/api'
import { authErrorMessage, passwordRules, useAuth } from '@/lib/auth'
import { cn } from '@/lib/cn'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [tried, setTried] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [badToken, setBadToken] = useState(!token)

  // The policy also forbids reusing the account email; the server checks that one.
  const passed = passwordRules.map(r => r.test(password, user?.email ?? ''))
  const pwOk = passed.every(Boolean)
  const pwErr = tried && !pwOk ? 'The password does not meet the rules below yet.' : undefined
  const confirmErr = tried && confirm !== password ? 'The two passwords do not match.' : undefined

  function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (!pwOk || confirm !== password) return
    setSubmitting(true); setError(null)
    authApi.reset(token, password)
      .then(async () => {
        if (user) await logout() // every session was revoked server-side
        navigate('/login?reset=1', { replace: true })
      })
      .catch((err) => {
        if (err instanceof ApiError && err.code === 'invalid_token') setBadToken(true)
        else setError(authErrorMessage(err))
        setSubmitting(false)
      })
  }

  return (
    <AuthShell footer={<><Link to="/login" className="text-ink underline underline-offset-4 decoration-line-2 hover:decoration-ink">Back to log in</Link></>}>
      <h1 className="text-[32px] leading-tight font-bold">Choose a new password</h1>
      {badToken ? (
        <Callout tone="warn" title="This reset link is invalid or has expired" className="mt-8">
          Reset links work once and expire after 30 minutes. <Link to="/forgot-password" className="underline underline-offset-2">Request a new link</Link>.
        </Callout>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4 mt-8">
          {error && <div role="alert" className="rounded-sm border border-bad/30 bg-bad-soft px-3.5 py-3 text-[13.5px] text-bad">{error}</div>}
          <Field label="New password" error={pwErr}>
            {(id, d) => (
              <PasswordInput id={id} aria-describedby={`${d ?? ''} pw-rules`} autoComplete="new-password" value={password} invalid={!!pwErr}
                onChange={e => setPassword(e.target.value)} />
            )}
          </Field>
          <ul id="pw-rules" className="-mt-1 space-y-1 text-[12.5px]" aria-label="Password rules">
            {passwordRules.map((r, i) => (
              <li key={r.id} className={cn('flex items-center gap-1.5', passed[i] ? 'text-good' : 'text-ink-3')}>
                {passed[i] ? <Check size={13} strokeWidth={2} aria-hidden /> : <Minus size={13} strokeWidth={1.75} aria-hidden />}
                {r.label}<span className="sr-only">{passed[i] ? '(met)' : '(not met)'}</span>
              </li>
            ))}
          </ul>
          <Field label="Confirm new password" error={confirmErr}>
            {(id, d) => (
              <PasswordInput id={id} aria-describedby={d} autoComplete="new-password" value={confirm} invalid={!!confirmErr}
                onChange={e => setConfirm(e.target.value)} />
            )}
          </Field>
          <p className="text-[12.5px] text-ink-3">Saving signs you out on every device.</p>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
            {submitting ? <><LoaderCircle size={16} strokeWidth={1.75} className="animate-spin" /> Saving</> : 'Set new password'}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
