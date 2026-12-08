import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Input, Label } from '@/components/ui/primitives'
import { cn } from '@/lib/cn'

/** Standalone auth frame: logo bar, a narrow form column, optional aside on wide screens. */
export function AuthShell({ children, aside, footer }: { children: ReactNode; aside?: ReactNode; footer?: ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="px-5 md:px-8 h-16 flex items-center justify-between border-b border-line">
        <Logo />
        <div className="text-[13.5px] text-ink-3">{footer}</div>
      </header>
      <div className="flex-1 grid lg:grid-cols-[1fr_minmax(0,540px)]">
        <div className="flex flex-col">
          <main className="flex-1 flex justify-center items-start px-5 py-10 md:py-16">
            <div className="w-full max-w-[400px]">{children}</div>
          </main>
          <div className="px-5 md:px-8 py-5 text-[12.5px] text-ink-3 flex flex-wrap gap-x-5 gap-y-1">
            <Link to="/privacy" className="hover:text-ink-2">Privacy</Link>
            <Link to="/terms" className="hover:text-ink-2">Terms</Link>
            <a href="mailto:help@mocklingo.app" className="hover:text-ink-2">help@mocklingo.app</a>
          </div>
        </div>
        <aside className="hidden lg:flex flex-col justify-center bg-pine text-paper px-14 py-16">{aside ?? <DefaultAside />}</aside>
      </div>
    </div>
  )
}

function DefaultAside() {
  return (
    <figure className="max-w-[400px]">
      <p className="text-[13px] text-paper/70">A sample follow-up</p>
      <blockquote className="mt-4 font-display text-[30px] leading-[1.2] font-semibold">
        Both transactions can read stock = 1. <span className="bg-mark text-ink box-decoration-clone px-1">What does your UPDATE look like?</span>
      </blockquote>
      <figcaption className="mt-5 text-[14px] text-paper/70">Yours will be about your own project.</figcaption>
    </figure>
  )
}

/** Plain four-colour G drawn from arcs. Not the official asset. */
export function GoogleMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden>
      <path d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" fill="#4285F4" />
      <path d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" fill="#34A853" />
      <path d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z" fill="#FBBC05" />
      <path d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" fill="#EA4335" />
    </svg>
  )
}

export function GoogleButton({ onClick, children = 'Continue with Google' }: { onClick?: () => void; children?: ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className="w-full h-10 inline-flex items-center justify-center gap-2.5 rounded-sm border border-line-2 bg-surface text-[14px] font-medium hover:border-ink-3 hover:bg-paper transition-colors">
      <GoogleMark />
      {children}
    </button>
  )
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-[12px] text-ink-3">
      <span className="h-px flex-1 bg-line" />or with email<span className="h-px flex-1 bg-line" />
    </div>
  )
}

/** Labelled input with inline error and hint. */
export function Field({ label, error, hint, right, children }: { label: string; error?: string; hint?: ReactNode; right?: ReactNode; children: (id: string, describedBy?: string) => ReactNode }) {
  const id = useId()
  const msgId = `${id}-msg`
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <Label htmlFor={id}>{label}</Label>
        {right}
      </div>
      {children(id, error || hint ? msgId : undefined)}
      {error
        ? <p id={msgId} className="mt-1.5 text-[12.5px] text-bad">{error}</p>
        : hint ? <div id={msgId} className="mt-1.5 text-[12.5px] text-ink-3">{hint}</div> : null}
    </div>
  )
}

export function PasswordInput({ invalid, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Input {...rest} type={show ? 'text' : 'password'} aria-invalid={invalid || undefined}
        className={cn('h-10 pr-16', invalid && 'border-bad hover:border-bad focus:border-bad focus:ring-bad/15')} />
      <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
        className="absolute right-1 top-1/2 -translate-y-1/2 h-8 px-2 inline-flex items-center gap-1 rounded-xs text-[12.5px] text-ink-3 hover:text-ink hover:bg-paper-2">
        {show ? <EyeOff size={14} strokeWidth={1.75} /> : <Eye size={14} strokeWidth={1.75} />}
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}

export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
export const invalidCls = 'border-bad hover:border-bad focus:border-bad focus:ring-bad/15'
