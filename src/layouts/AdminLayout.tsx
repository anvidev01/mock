import { useState } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { Gauge, ListChecks, Scale, Library, Users, Cpu, ArrowLeft, Menu, X } from 'lucide-react'
import { LogoMark } from '@/components/Logo'
import { cn } from '@/lib/cn'

const items = [
  { to: '/admin', label: 'Overview', icon: Gauge, end: true },
  { to: '/admin/questions', label: 'Question review', icon: ListChecks },
  { to: '/admin/rubrics', label: 'Rubrics', icon: Scale },
  { to: '/admin/content', label: 'Learning content', icon: Library },
  { to: '/admin/users', label: 'Users & plans', icon: Users },
  { to: '/admin/usage', label: 'AI usage & cost', icon: Cpu },
]

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-col h-full">
      <div className="h-14 flex items-center gap-2 px-4 border-b border-room-line">
        <LogoMark className="text-paper [&_path]:fill-ink" />
        <span className="font-semibold text-paper text-[15px]">mocklingo</span>
        <span className="ml-1 font-mono text-[10.5px] uppercase tracking-wider text-ink-4 border border-room-line rounded-xs px-1.5 py-0.5">admin</span>
      </div>
      <nav className="flex-1 p-3 space-y-px">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate}
            className={({ isActive }) => cn('flex items-center gap-2.5 h-8 px-2.5 rounded-sm text-[13.5px]',
              isActive ? 'bg-room-2 text-paper' : 'text-ink-4 hover:text-paper hover:bg-room-2/60')}>
            <Icon size={16} strokeWidth={1.75} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-room-line">
        <Link to="/app" className="flex items-center gap-2 h-8 px-2.5 text-[13px] text-ink-4 hover:text-paper"><ArrowLeft size={14} /> Back to candidate app</Link>
      </div>
    </div>
  )
}

/** Internal console for content reviewers and operators. Dark rail distinguishes it from the candidate app. */
export default function AdminLayout() {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-dvh lg:pl-56">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-56 bg-room"><Nav /></aside>
      {open && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 bg-room">
            <button className="absolute top-3.5 right-3 p-1.5 text-ink-4" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button>
            <Nav onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
      <header className="lg:hidden sticky top-0 z-30 h-14 flex items-center gap-3 px-4 bg-room text-paper">
        <button onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
        <span className="font-semibold">Admin</span>
      </header>
      <main className="px-4 md:px-8 py-6 md:py-8 max-w-[1320px]"><Outlet /></main>
    </div>
  )
}
