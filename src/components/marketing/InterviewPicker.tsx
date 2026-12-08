import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { ButtonLink } from '@/components/ui/primitives'
import { interviewPicks } from '@/data/marketing'
import { cn } from '@/lib/cn'

export function InterviewPicker() {
  const [id, setId] = useState(interviewPicks[0].id)
  const pick = interviewPicks.find(p => p.id === id)!
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Interview type">
        {interviewPicks.map(p => (
          <button key={p.id} type="button" role="radio" aria-checked={p.id === id} onClick={() => setId(p.id)}
            className={cn('h-10 px-4 rounded-full border text-[14px] font-medium transition-colors',
              p.id === id ? 'bg-ink border-ink text-paper' : 'bg-surface border-line-2 text-ink-2 hover:border-ink hover:text-ink')}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid md:grid-cols-[1.7fr_1fr] rounded-lg border border-line bg-surface overflow-hidden" aria-live="polite">
        <div className="px-5 sm:px-8 py-6">
          <p className="text-[13px] text-ink-3">Example questions</p>
          <ul className="mt-2">
            {pick.questions.map(q => (
              <li key={q} className="py-4 border-b border-line last:border-0 text-[17px] sm:text-[19px] leading-snug">{q}</li>
            ))}
          </ul>
        </div>
        <div className="px-5 sm:px-8 py-6 border-t md:border-t-0 md:border-l border-line bg-paper-2/50 flex flex-col">
          <div className="font-mono tabular leading-none text-[48px]">{pick.minutes}<span className="text-[15px] text-ink-3 ml-2">minutes</span></div>
          <p className="mt-4 text-[14.5px] text-ink-2 leading-relaxed">{pick.about}</p>
          {pick.pro && <p className="mt-3 text-[13px] text-ink-2"><span className="mark">Part of the planned Pro plan, which isn’t open yet.</span> A free technical round also asks about your projects.</p>}
          <div className="mt-6 md:mt-auto md:pt-6">
            <ButtonLink to="/signup" variant="primary" size="lg" className="w-full">
              {pick.pro ? 'Start free with Technical' : `Start free: ${pick.label}`} <ArrowRight size={16} strokeWidth={1.75} />
            </ButtonLink>
          </div>
        </div>
      </div>
    </div>
  )
}
