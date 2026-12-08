import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

/** An M standing on a highlighter stroke. */
export function LogoMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <rect x="5" y="21" width="22" height="6" rx="1" fill="var(--color-mark)" />
      <path d="M7.5 23V7h3.6l4.9 7.4L20.9 7h3.6v16h-3.4V12.8L16 20.2l-5.1-7.4V23z" fill="var(--color-paper)" />
    </svg>
  )
}

export function Logo({ to = '/', className, light }: { to?: string; className?: string; light?: boolean }) {
  return (
    <Link to={to} className={cn('inline-flex items-center gap-2 font-display font-bold text-[18px] tracking-[-0.03em]', light ? 'text-paper' : 'text-ink', className)}>
      <LogoMark className={light ? 'text-paper [&_path]:fill-ink' : 'text-pine'} />
      mocklingo
    </Link>
  )
}
