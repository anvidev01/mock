import { Link, useLocation } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { ButtonLink } from '@/components/ui/primitives'

const suggestions = [
  { to: '/app', label: 'Dashboard', note: 'your readiness and next task' },
  { to: '/app/interviews/new', label: 'Start an interview', note: 'pick type, length and difficulty' },
  { to: '/app/interviews', label: 'Interview history', note: 'past sessions and reports' },
  { to: '/app/resume', label: 'Resume studio', note: 'versions and ATS score' },
  { to: '/pricing', label: 'Pricing', note: 'what is free and what is planned' },
]

export default function NotFound() {
  const { pathname } = useLocation()
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="px-5 md:px-8 h-16 flex items-center border-b border-line"><Logo /></header>
      <main className="flex-1 px-5 md:px-8 py-14 md:py-24">
        <div className="mx-auto max-w-[640px]">
          <div className="font-mono text-[13px] text-ink-3">404 · <span className="break-all">{pathname}</span></div>
          <h1 className="mt-3 text-[34px] sm:text-[40px] font-bold leading-tight">There is no page at this address.</h1>
          <p className="mt-3 text-[15px] text-ink-2 leading-relaxed">
            The link may be old, or a report you are looking for may have been deleted. Deleted data cannot be restored.
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <ButtonLink to="/" variant="secondary">Home</ButtonLink>
            <ButtonLink to="/app" variant="primary">Go to the app</ButtonLink>
          </div>
          <div className="mt-12 eyebrow">You might have meant</div>
          <ul className="mt-3 border-t border-line">
            {suggestions.map(s => (
              <li key={s.to} className="border-b border-line">
                <Link to={s.to} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-3 group">
                  <span className="text-[14.5px] font-medium group-hover:underline underline-offset-4">{s.label}</span>
                  <span className="text-[13px] text-ink-3">{s.note}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-[13px] text-ink-3">If you followed a link inside Mocklingo to get here, tell us at <a href="mailto:help@mocklingo.app" className="underline underline-offset-2">help@mocklingo.app</a>.</p>
        </div>
      </main>
    </div>
  )
}
