import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { AuthShell } from '@/components/marketing/auth'
import { Callout } from '@/components/ui/primitives'
import { authApi } from '@/lib/api'
import { authErrorMessage, useAuth } from '@/lib/auth'

export default function VerifyEmail() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { user, refresh } = useAuth()
  const [state, setState] = useState<'busy' | 'ok' | 'error'>(token ? 'busy' : 'error')
  const [message, setMessage] = useState(token ? '' : 'This verification link is missing its token.')
  const started = useRef(false)

  useEffect(() => {
    if (!token || started.current) return
    started.current = true // tokens are single-use; avoid a second call in StrictMode
    authApi.verify(token)
      .then(async () => { setState('ok'); await refresh() })
      .catch((e) => { setState('error'); setMessage(authErrorMessage(e)) })
  }, [token, refresh])

  const link = 'text-ink underline underline-offset-4 decoration-line-2 hover:decoration-ink'
  return (
    <AuthShell>
      <h1 className="text-[32px] leading-tight font-bold">Confirm your email</h1>
      <div className="mt-8" aria-live="polite">
        {state === 'busy' && <p className="flex items-center gap-2 text-[14px] text-ink-3"><LoaderCircle size={16} className="animate-spin" aria-hidden /> Checking your link…</p>}
        {state === 'ok' && (
          <Callout tone="good" title="Email confirmed">
            Thanks. <Link to={user ? '/app' : '/login'} className={link}>{user ? 'Continue to Mocklingo' : 'Log in'}</Link>
          </Callout>
        )}
        {state === 'error' && (
          <Callout tone="warn" title="We could not confirm your email">
            {message} {user ? 'Use “Resend link” in the banner at the top of the app to get a new one.' : <>Log in and use “Resend link” to get a new one. <Link to="/login" className={link}>Log in</Link></>}
          </Callout>
        )}
      </div>
    </AuthShell>
  )
}
