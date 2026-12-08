import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, Link, useNavigate } from 'react-router-dom'
import {
  LayoutGrid, Mic, ShieldQuestion, FileText, Briefcase, Route, Code2, BookOpen, LineChart,
  Bookmark, Bell, Settings, Search, Menu, X, LogOut, CircleHelp, Plus, Ellipsis,
} from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Avatar, Kbd, buttonClass } from '@/components/ui/primitives'
import { Meter } from '@/components/ui/charts'
import { useAuth, displayName } from '@/lib/auth'
import { useUsage } from '@/lib/usage'
import { api, NOTIFICATIONS_CHANGED } from '@/lib/api'
import { cn } from '@/lib/cn'
import { CommandPalette, useSlashShortcut } from '@/components/search/CommandPalette'

type Item = { to: string; label: string; icon: typeof Mic; end?: boolean; badge?: string }
export const appNav: { group?: string; items: Item[] }[] = [
  { items: [{ to: '/app', label: 'Home', icon: LayoutGrid, end: true }] },
  {
    group: 'Practise',
    items: [
      { to: '/app/interviews', label: 'Interviews', icon: Mic },
      { to: '/app/defense', label: 'Resume Defense', icon: ShieldQuestion },
      { to: '/app/practice', label: 'Question bank', icon: Code2 },
    ],
  },
  {
    group: 'Prepare',
    items: [
      { to: '/app/resume', label: 'Resume', icon: FileText },
      { to: '/app/jobs', label: 'Job descriptions', icon: Briefcase },
      { to: '/app/learn', label: 'Learning plan', icon: Route },
      { to: '/app/library', label: 'Library', icon: BookOpen },
    ],
  },
  {
    group: 'Track',
    items: [
      { to: '/app/progress', label: 'Progress', icon: LineChart },
      { to: '/app/bookmarks', label: 'Bookmarks', icon: Bookmark },
    ],
  },
]

function NavItem({ item, onNavigate }: { item: Item; onNavigate?: () => void }) {
  const Icon = item.icon
  return (
    <NavLink to={item.to} end={item.end} onClick={onNavigate}
      className={({ isActive }) => cn(
        'group flex items-center gap-2.5 h-9 lg:h-8 px-2.5 rounded-sm text-[13.5px] transition-colors',
        isActive ? 'bg-pine text-white font-medium [&>svg]:text-mark' : 'text-ink-2 hover:text-ink hover:bg-paper-2',
      )}>
      <Icon size={16} strokeWidth={1.75} className="shrink-0 opacity-80" />
      <span className="truncate">{item.label}</span>
      {item.badge && <span className="ml-auto font-mono text-[11px] text-ink-3">{item.badge}</span>}
    </NavLink>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { data: usage } = useUsage()
  const used = usage?.interviews.used ?? 0
  const limit = usage && typeof usage.interviews.limit === 'number' ? usage.interviews.limit : 0
  const left = Math.max(0, limit - used)
  return (
    <div className="flex flex-col h-full">
      <div className="h-14 flex items-center px-4"><Logo to="/app" /></div>
      <div className="px-3 pb-3">
        <Link to="/app/interviews/new" onClick={onNavigate} className={buttonClass('secondary', 'md', 'w-full justify-start')}>
          <Plus size={15} strokeWidth={2} /> Start an interview
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto scroll-thin px-3 pb-4 space-y-4" aria-label="Main">
        {appNav.map((g, i) => (
          <div key={i}>
            {g.group && <div className="px-2.5 mb-1 text-[11.5px] font-medium text-ink-3">{g.group}</div>}
            <div className="space-y-px">{g.items.map(it => <NavItem key={it.to} item={it} onNavigate={onNavigate} />)}</div>
          </div>
        ))}
      </nav>
      <div className="border-t border-line p-3 space-y-3">
        <Link to="/app/settings/billing" onClick={onNavigate} className="block rounded-sm px-2.5 py-2 hover:bg-paper-2">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="text-ink-2">{usage?.tier ?? 'Plan'}</span>
            <span className="text-ink-3 tabular-nums whitespace-nowrap">{usage ? `${left} of ${limit} left` : '…'}</span>
          </div>
          <Meter value={used} max={Math.max(limit, 1)} tone="ink" height={4} className="mt-2" label="Interviews used this month" />
          <div className="mt-1.5 text-[12px] text-ink-3">Interviews, resets monthly. Under {usage?.rules?.shortSessionMinutes ?? 5} min doesn't count.</div>
        </Link>
        <div className="space-y-px">
          <NavItem item={{ to: '/app/settings', label: 'Settings', icon: Settings }} onNavigate={onNavigate} />
          <a href="mailto:help@mocklingo.app" className="flex items-center gap-2.5 h-8 px-2.5 rounded-sm text-[13.5px] text-ink-2 hover:text-ink hover:bg-paper-2">
            <CircleHelp size={16} strokeWidth={1.75} className="opacity-80" /> Help
          </a>
        </div>
      </div>
    </div>
  )
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState(false)
  const { user, profile, logout } = useAuth()
  const navigate = useNavigate()
  const name = displayName(user, profile)
  const signOut = async () => { setOpen(false); await logout(); navigate('/login') }
  useSlashShortcut(useCallback(() => setSearch(true), []))
  const unread = useUnreadCount()
  return (
    <header className="print:hidden sticky top-0 z-30 h-14 flex items-center gap-3 px-4 md:px-6 bg-paper border-b border-line">
      <button className="lg:hidden -ml-1 p-1.5 text-ink-2 hover:text-ink" onClick={onMenu} aria-label="Open menu"><Menu size={20} /></button>
      <div className="lg:hidden"><Logo to="/app" /></div>
      <CommandPalette open={search} onClose={() => setSearch(false)} />
      <button onClick={() => setSearch(true)} aria-label="Search" className="hidden md:flex items-center gap-2 h-9 w-80 px-3 rounded-sm border border-line bg-surface text-[13px] text-ink-3 hover:border-ink-4">
        <Search size={14} /> Search questions, topics, reports
        <span className="ml-auto"><Kbd>/</Kbd></span>
      </button>
      <div className="ml-auto flex items-center gap-1">
        <button onClick={() => setSearch(true)} className="md:hidden p-2 rounded-sm text-ink-2 hover:bg-paper-2" aria-label="Search"><Search size={18} strokeWidth={1.75} /></button>
        <NavLink to="/app/notifications" className={({ isActive }) => cn('relative p-2 rounded-sm hover:bg-paper-2', isActive ? 'text-ink' : 'text-ink-2')} aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
          <Bell size={18} strokeWidth={1.75} />
          {unread > 0 && <span data-testid="notif-dot" className="absolute top-1.5 right-1.5 size-2 rounded-full bg-signal ring-2 ring-paper" aria-hidden />}
        </NavLink>
        <div className="relative">
          <button onClick={() => setOpen(o => !o)} className="flex items-center gap-2 pl-1.5 pr-2 h-9 rounded-sm hover:bg-paper-2" aria-haspopup="menu" aria-expanded={open}>
            <Avatar name={name} size={26} />
            <span className="hidden sm:block text-[13px] text-ink-2">{name.split(' ')[0]}</span>
          </button>
          {open && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
              <div role="menu" className="absolute right-0 mt-1 z-20 w-56 bg-surface border border-line-2 rounded-sm py-1 shadow-[0_8px_24px_-8px_rgba(22,24,29,.25)] text-[13.5px]">
                <div className="px-3 py-2 border-b border-line">
                  <div className="font-medium">{name}</div>
                  <div className="text-[12px] text-ink-3 truncate">{user?.email}</div>
                </div>
                <Link to="/app/settings" onClick={() => setOpen(false)} className="block px-3 py-1.5 hover:bg-paper">Profile & settings</Link>
                <Link to="/app/settings/billing" onClick={() => setOpen(false)} className="block px-3 py-1.5 hover:bg-paper">Plan & billing</Link>
                {user?.role === 'admin' && <Link to="/admin" onClick={() => setOpen(false)} className="block px-3 py-1.5 hover:bg-paper text-ink-3">Admin console</Link>}
                <button onClick={signOut} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-paper border-t border-line mt-1 text-left"><LogOut size={14} /> Sign out</button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export function MobileDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null
  return (
    <div className="lg:hidden fixed inset-0 z-40">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 w-72 bg-paper border-r border-line">
        <button className="absolute top-3.5 right-3 p-1.5 text-ink-2" onClick={onClose} aria-label="Close menu"><X size={18} /></button>
        {children}
      </div>
    </div>
  )
}

const tabs: Item[] = [
  { to: '/app', label: 'Home', icon: LayoutGrid, end: true },
  { to: '/app/interviews', label: 'Interview', icon: Mic },
  { to: '/app/learn', label: 'Learn', icon: Route },
  { to: '/app/resume', label: 'Resume', icon: FileText },
]
function TabBar({ onMore }: { onMore: () => void }) {
  const cls = 'flex flex-col items-center justify-center gap-0.5 text-[11px]'
  return (
    <nav aria-label="Tabs" className="lg:hidden print:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-5 h-16 pb-[env(safe-area-inset-bottom)] bg-surface border-t border-line">
      {tabs.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => cn(cls, isActive ? 'text-pine font-semibold' : 'text-ink-3')}>
          {({ isActive }) => <><span className={cn('flex h-6 w-11 items-center justify-center rounded-full', isActive && 'bg-mark')}><Icon size={18} strokeWidth={1.75} /></span>{label}</>}
        </NavLink>
      ))}
      <button type="button" onClick={onMore} className={cn(cls, 'text-ink-3')}><span className="flex h-6 items-center"><Ellipsis size={18} /></span>More</button>
    </nav>
  )
}

/** Signed-in candidate shell: sidebar on desktop, bottom tabs and drawer on mobile. Pages render inside <main>. */
export default function AppLayout() {
  const [drawer, setDrawer] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="min-h-dvh lg:pl-60 print:!pl-0">
      <aside className="hidden lg:block print:!hidden fixed inset-y-0 left-0 w-60 border-r border-line bg-paper">
        <Sidebar />
      </aside>
      <MobileDrawer open={drawer} onClose={() => setDrawer(false)}><Sidebar onNavigate={() => setDrawer(false)} /></MobileDrawer>
      <TopBar onMenu={() => setDrawer(true)} />
      <main className="px-4 md:px-8 pt-6 md:pt-8 pb-24 lg:pb-10 max-w-[1240px] mx-auto">
        <Outlet />
      </main>
      <TabBar onMore={() => setDrawer(true)} />
    </div>
  )
}

/** Unread notification count for the top-bar dot: polled every 60 s, on route change and when the notifications page changes it. */
function useUnreadCount() {
  const [unread, setUnread] = useState(0)
  const { pathname } = useLocation()
  const load = useCallback(() => { api.get<{ unread: number }>('/notifications/unread-count').then(r => setUnread(r.unread), () => {}) }, [])
  useEffect(() => { load() }, [load, pathname])
  useEffect(() => {
    const t = window.setInterval(load, 60_000)
    window.addEventListener(NOTIFICATIONS_CHANGED, load)
    return () => { window.clearInterval(t); window.removeEventListener(NOTIFICATIONS_CHANGED, load) }
  }, [load])
  return unread
}
