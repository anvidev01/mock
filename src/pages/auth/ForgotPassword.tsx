import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { AuthShell, emailOk, Field, invalidCls } from '@/components/marketing/auth'
import { Button, Input } from '@/components/ui/primitives'
import { authApi } from '@/lib/api'
import { authErrorMessage } from '@/lib/auth'
import { cn } from '@/lib/cn'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const emailErr = touched && !emailOk(email) ? (email ? 'That does not look like an email address.' : 'Enter the email you signed up with.') : undefined

  function submit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!emailOk(email)) return
    setSubmitting(true); setError(null)
    authApi.forgot(email.trim())
      .then(() => setSent(true))
      .catch((err) => setError(authErrorMessage(err)))
      .finally(() => setSubmitting(false))
  }

  return (
    <AuthShell footer={<>Remembered it? <Link to="/login" className="text-ink underline underline-offset-4 decoration-line-2 hover:decoration-ink">Back to log in</Link></>}>
      <h1 className="text-[32px] leading-tight font-bold">Reset your password</h1>
      {sent ? (
        <div role="status" className="mt-8 rounded-sm border border-line bg-paper px-4 py-3.5 text-[14px] text-ink-2">
          <p className="font-medium text-ink">Check your inbox</p>
          <p className="mt-1">If an account exists for {email.trim()}, we've sent a link to reset your password. It works once and expires in 30 minutes.</p>
          <button type="button" onClick={() => setSent(false)} className="mt-3 text-[13px] underline underline-offset-2 text-ink-3 hover:text-ink rounded-sm focus-visible:outline-2">Use a different email</button>
        </div>
      ) : (
        <>
          <p className="mt-1.5 text-[14px] text-ink-3">Enter your account email and we'll send you a reset link.</p>
          <form onSubmit={submit} noValidate className="space-y-4 mt-8">
            {error && <div role="alert" className="rounded-sm border border-bad/30 bg-bad-soft px-3.5 py-3 text-[13.5px] text-bad">{error}</div>}
            <Field label="Email" error={emailErr}>
              {(id, d) => (
                <Input id={id} aria-describedby={d} type="email" autoComplete="email" value={email} aria-invalid={!!emailErr || undefined}
                  onChange={e => setEmail(e.target.value)} onBlur={() => setTouched(true)} className={cn('h-10', emailErr && invalidCls)} />
              )}
            </Field>
            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
              {submitting ? <><LoaderCircle size={16} strokeWidth={1.75} className="animate-spin" /> Sending</> : 'Send reset link'}
            </Button>
          </form>
        </>
      )}
    </AuthShell>
  )
}
