import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ButtonLink, EmptyState } from '@/components/ui/primitives'

/** Not-found state for detail pages keyed by a URL param. Never falls back to another record. */
export function MissingRecord({ back, backLabel, title, body }: { back: string; backLabel: string; title: string; body: ReactNode }) {
  return (
    <div>
      <Link to={back} className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink"><ArrowLeft size={14} /> {backLabel}</Link>
      <EmptyState className="mt-6" title={title} body={body} action={<ButtonLink to={back} size="sm">{backLabel}</ButtonLink>} />
    </div>
  )
}
