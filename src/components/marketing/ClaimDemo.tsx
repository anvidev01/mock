import { useEffect, useRef, useState } from 'react'
import { EvidenceTag, evidenceMeta } from '@/components/ui/primitives'
import { sampleClaims } from '@/data/marketing'
import { cn } from '@/lib/cn'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Hero demo: pick a resume claim, watch it get questioned. Scripted sample data.
 * `step` counts answer words; the follow-up and verdict arrive a few ticks later.
 * Unrevealed text stays in the layout (invisible) so the card never jumps while streaming.
 */
export function ClaimDemo() {
  const [id, setId] = useState(sampleClaims[0].id)
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const claim = sampleClaims.find(c => c.id === id)!
  const words = claim.answer.split(' ')
  const followAt = words.length + 8
  const verdictAt = followAt + 14

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!seen) return
    if (reduced()) { setStep(verdictAt); return }
    if (step >= verdictAt) return
    const t = setTimeout(() => setStep(s => s + 1), 55)
    return () => clearTimeout(t)
  }, [seen, step, verdictAt])

  const pick = (next: string) => { setId(next); setStep(0) }
  const said = Math.min(step, words.length)

  return (
    <div ref={ref} className="rounded-lg border border-line-2 bg-surface shadow-[0_24px_60px_-32px_rgba(16,33,26,0.35)] overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 h-11 border-b border-line text-[12.5px] text-ink-3">
        <span className="truncate">Resume · QuickBite, canteen app</span>
        <span className="shrink-0 rounded-xs border border-line-2 px-1.5 py-px text-[11.5px] text-ink-2">Sample</span>
      </div>

      <div className="px-4 sm:px-5 pt-3 pb-4">
        <p className="text-[12.5px] text-ink-3 mb-1.5" id="claim-help">Pick a line to be questioned on it.</p>
        <ul aria-labelledby="claim-help">
          {sampleClaims.map(c => {
            const on = c.id === id
            return (
              <li key={c.id}>
                <button type="button" aria-pressed={on} onClick={() => pick(c.id)}
                  className={cn('group w-full flex gap-2.5 text-left py-1.5 text-[14.5px] leading-snug rounded-xs', on ? 'text-ink font-medium' : 'text-ink-2 hover:text-ink')}>
                  <span aria-hidden className="text-ink-4">•</span>
                  <span><span className={cn(on ? 'mark' : 'group-hover:underline decoration-line-2 underline-offset-4')}>{c.text}</span></span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="border-t border-line bg-paper px-4 sm:px-5 py-4 min-h-[316px] sm:min-h-[272px]">
        <p className="sr-only" aria-live="polite">
          Interviewer: {claim.question} Candidate: {claim.answer} Follow-up: {claim.followUp} Verdict: {evidenceMeta[claim.status].label}. {claim.verdict}
        </p>
        <div aria-hidden className="space-y-3">
          <Turn who="Interviewer"><p className="font-medium">{claim.question}</p></Turn>
          <Turn who="Candidate">
            <p className="font-serif italic text-[16.5px] leading-snug text-ink-2">
              {words.slice(0, said).join(' ')}
              <span className="invisible"> {words.slice(said).join(' ')}</span>
            </p>
          </Turn>
          <Turn who="Follow-up" className={cn(step < followAt && 'invisible')}><p className="font-medium">{claim.followUp}</p></Turn>
        </div>
        <div aria-hidden className={cn('mt-4 pt-3 border-t border-line flex flex-col sm:flex-row sm:items-start gap-x-3 gap-y-1.5', step < verdictAt && 'invisible')}>
          <span className="self-start shrink-0"><EvidenceTag status={claim.status} /></span>
          <p className="text-[13px] text-ink-2 leading-snug">{claim.verdict}</p>
        </div>
      </div>
    </div>
  )
}

function Turn({ who, children, className }: { who: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('grid sm:grid-cols-[80px_1fr] gap-x-3 text-[14px] leading-snug', className)}>
      <span className="text-[12px] text-ink-3 sm:pt-px">{who}</span>
      {children}
    </div>
  )
}
