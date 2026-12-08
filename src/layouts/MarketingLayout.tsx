import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { buttonClass } from '@/components/ui/primitives'

const links = [
  { to: '/#how', label: 'How it works' },
  { to: '/#types', label: 'Interview types' },
  { to: '/sample-report', label: 'Sample report' },
  { to: '/pricing', label: 'Pricing' },
]

export default function MarketingLayout() {
  const [open, setOpen] = useState(false)
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    setOpen(false)
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash, key])

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [open])

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="sticky top-0 z-30 bg-paper border-b border-line">
        <div className="mx-auto max-w-[1160px] px-5 md:px-8 h-16 flex items-center gap-10">
          <Logo />
          <nav className="hidden md:flex items-center gap-7 text-[14px] text-ink-2" aria-label="Primary">
            {links.map(l => <Link key={l.to} to={l.to} aria-current={pathname === l.to ? 'page' : undefined} className="hover:text-ink aria-[current=page]:text-ink aria-[current=page]:font-medium">{l.label}</Link>)}
          </nav>
          <div className="ml-auto hidden md:flex items-center gap-2">
            <Link to="/login" className={buttonClass('ghost', 'md')}>Log in</Link>
            <Link to="/signup" className={buttonClass('primary', 'md')}>Start free</Link>
          </div>
          <button type="button" className="md:hidden ml-auto -mr-2 p-2" onClick={() => setOpen(o => !o)} aria-label="Menu" aria-expanded={open} aria-controls="mobile-menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {open && (
          <div id="mobile-menu" className="md:hidden absolute inset-x-0 top-full h-[calc(100dvh-4rem)] overflow-y-auto bg-paper px-5 pb-8 flex flex-col">
            <nav aria-label="Primary">
              {links.map(l => <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="block py-4 border-b border-line font-display text-[22px] font-semibold">{l.label}</Link>)}
            </nav>
            <div className="mt-auto grid gap-2 pt-6">
              <Link to="/signup" className={buttonClass('primary', 'lg')}>Start free</Link>
              <Link to="/login" className={buttonClass('secondary', 'lg')}>Log in</Link>
            </div>
          </div>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-line mt-20 md:mt-24">
        <div className="mx-auto max-w-[1160px] px-5 md:px-8 py-8 flex flex-col md:flex-row md:items-center gap-x-10 gap-y-4 text-[13.5px] text-ink-3">
          <Logo />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/pricing" className="hover:text-ink">Pricing</Link>
            <Link to="/sample-report" className="hover:text-ink">Sample report</Link>
            <Link to="/privacy" className="hover:text-ink">Privacy</Link>
            <Link to="/terms" className="hover:text-ink">Terms</Link>
            <a href="mailto:help@mocklingo.app" className="hover:text-ink">help@mocklingo.app</a>
          </nav>
          <span className="md:ml-auto">© 2026 Mocklingo</span>
        </div>
      </footer>
    </div>
  )
}
