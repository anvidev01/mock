import { useEffect, type ReactNode, type ThHTMLAttributes, type TdHTMLAttributes } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Horizontally scrollable table shell with the standard header style. */
export function DataTable({ children, minWidth = 760, className }: { children: ReactNode; minWidth?: number; className?: string }) {
  return (
    <div className={cn('bg-surface border border-line rounded-md overflow-x-auto scroll-thin', className)}>
      <table className="w-full text-[13.5px]" style={{ minWidth }}>{children}</table>
    </div>
  )
}
export function Th({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={cn('bg-paper-2 text-ink-3 text-[12px] font-medium text-left h-9 px-3 first:pl-4 whitespace-nowrap border-b border-line', className)} {...rest} />
}
export function Td({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-3 first:pl-4 py-2.5 align-middle border-b border-line', className)} {...rest} />
}

/** Right-hand side panel. Full screen on mobile. */
export function Drawer({ open, onClose, title, meta, children, footer, width = 520 }: {
  open: boolean; onClose: () => void; title: ReactNode; meta?: ReactNode; children: ReactNode; footer?: ReactNode; width?: number
}) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} />
      <div className="absolute inset-y-0 right-0 w-full bg-surface border-l border-line-2 flex flex-col shadow-[-12px_0_40px_-20px_rgba(22,24,29,.35)]" style={{ maxWidth: width }}>
        <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-line">
          <div className="min-w-0">
            {meta && <div className="eyebrow mb-1">{meta}</div>}
            <h2 className="text-[15px] font-semibold leading-snug">{title}</h2>
          </div>
          <button onClick={onClose} className="p-1 -mr-1 text-ink-3 hover:text-ink" aria-label="Close panel"><X size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-4">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-line bg-paper/60">{footer}</div>}
      </div>
    </div>
  )
}

export function Dot({ tone }: { tone: 'good' | 'warn' | 'bad' | 'info' | 'muted' }) {
  const c = { good: 'bg-good', warn: 'bg-warn', bad: 'bg-bad', info: 'bg-info', muted: 'bg-ink-4' }[tone]
  return <span className={cn('inline-block size-1.5 rounded-full shrink-0', c)} aria-hidden />
}

export function SectionTitle({ children, meta, action }: { children: ReactNode; meta?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 mb-2.5">
      <div className="flex items-baseline gap-2 min-w-0">
        <h2 className="text-sm font-semibold">{children}</h2>
        {meta && <span className="text-[12.5px] text-ink-3 truncate">{meta}</span>}
      </div>
      {action}
    </div>
  )
}
