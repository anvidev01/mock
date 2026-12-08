import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { ButtonLink } from '@/components/ui/primitives'
import { ClaimDemo } from '@/components/marketing/ClaimDemo'
import { PrepLoop } from '@/components/marketing/PrepLoop'
import { InterviewPicker } from '@/components/marketing/InterviewPicker'
import { evidenceRows, homeFaq, privacyPoints } from '@/data/marketing'
import { dimensions, report } from '@/data/report'
import { cn } from '@/lib/cn'

const wrap = 'mx-auto max-w-[1160px] px-5 md:px-8'
const h2 = 'text-[30px] sm:text-[40px] leading-[1.08] font-bold text-balance'
const textLink = 'underline underline-offset-4 decoration-line-2 hover:decoration-ink'

export default function Landing() {
  return (
    <>
      <section className={cn(wrap, 'pt-10 lg:pt-14 pb-16 lg:pb-24 grid lg:grid-cols-[1fr_1.05fr] gap-x-14 gap-y-10 items-center')}>
        <div>
          <h1 className="text-[42px] sm:text-[58px] lg:text-[62px] leading-[1.02] font-bold tracking-[-0.035em]">
            Every line on your resume is a <span className="mark whitespace-nowrap">question waiting.</span>
          </h1>
          <p className="mt-6 text-[17px] leading-relaxed text-ink-2 max-w-[30rem]">
            Mocklingo interviews you on your own projects and the job you want, follows up on what you say, and quotes your answers back in the report.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <ButtonLink to="/signup" variant="primary" size="lg">Start free <ArrowRight size={16} strokeWidth={1.75} /></ButtonLink>
            <Link to="/sample-report" className={cn('text-[15px]', textLink)}>Read a sample report</Link>
          </div>
          <p className="mt-5 text-[13px] text-ink-3 max-w-sm">3 interviews a month, no card. Type your answers, or speak them (best in Chrome). For SDE-1 roles, in English.</p>
        </div>
        <div id="defense" className="scroll-mt-24 min-w-0"><ClaimDemo /></div>
      </section>

      <section id="how" className="bg-pine text-paper scroll-mt-16 [&_:focus-visible]:outline-mark">
        <div className={cn(wrap, 'py-16 md:py-24')}>
          <h2 className={cn(h2, 'max-w-2xl mb-10')}>One interview is a measurement. The loop is the practice.</h2>
          <PrepLoop />
        </div>
      </section>

      <section id="types" className={cn(wrap, 'pt-20 md:pt-28 scroll-mt-20')}>
        <h2 className={h2}>Start from a pick</h2>
        <p className="mt-3 mb-8 text-[15.5px] text-ink-2 max-w-xl">Choose the round you are most worried about. Add your resume and a job description to make the questions yours.</p>
        <InterviewPicker />
      </section>

      <Report />

      <section className={cn(wrap, 'pt-20 md:pt-28 grid lg:grid-cols-[1fr_1.35fr] gap-x-16 gap-y-14')}>
        <div id="privacy" className="scroll-mt-24">
          <h2 className="text-[24px] font-bold">What happens to your data</h2>
          <dl className="mt-5 border-t border-ink">
            {privacyPoints.map(p => (
              <div key={p.k} className="py-3 border-b border-line">
                <dt className="text-[14px] font-semibold">{p.k}</dt>
                <dd className="mt-0.5 text-[14px] text-ink-2">{p.v}</dd>
              </div>
            ))}
          </dl>
          <Link to="/privacy" className={cn('mt-4 inline-block text-[14px]', textLink)}>Privacy policy</Link>
        </div>
        <div>
          <h2 className="text-[24px] font-bold">Fair questions</h2>
          <div className="mt-5 border-t border-ink">
            {homeFaq.map(f => <Faq key={f.q} q={f.q}>{f.a}</Faq>)}
          </div>
        </div>
      </section>

      <section className={cn(wrap, 'pt-20 md:pt-28')}>
        <div className="rounded-lg bg-mark px-6 sm:px-10 py-10 md:py-14 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <h2 className="text-[32px] sm:text-[44px] leading-[1.06] font-bold max-w-2xl text-balance">Hear the <span className="whitespace-nowrap">follow-up</span> here before you hear it from a panel.</h2>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 shrink-0">
            <ButtonLink to="/signup" variant="primary" size="lg">Start free <ArrowRight size={16} strokeWidth={1.75} /></ButtonLink>
            <Link to="/pricing" className="text-[15px] underline underline-offset-4">Pricing</Link>
          </div>
        </div>
      </section>
    </>
  )
}

function Report() {
  return (
    <section id="reports" className={cn(wrap, 'pt-20 md:pt-28 scroll-mt-20')}>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-ink">
        <div>
          <h2 className={h2}>No score without a quote</h2>
          <p className="mt-3 text-[15.5px] text-ink-2 max-w-xl">From a sample report: a final-year student, {report.duration} of backend questions.</p>
        </div>
        <div className="shrink-0">
          <div className="font-mono tabular text-[56px] leading-none">{report.score}<span className="text-[18px] text-ink-3">/100</span></div>
          <div className="text-[13px] text-ink-3 mt-1">Sample session score</div>
        </div>
      </div>
      <ul>
        {evidenceRows.map(r => {
          const d = dimensions.find(x => x.key === r.dim)!
          return (
            <li key={r.dim} className="grid grid-cols-[auto_1fr] md:grid-cols-[200px_1.4fr_1fr] gap-x-8 gap-y-3 py-6 border-b border-line">
              <div className="max-md:col-span-2 flex md:block items-baseline gap-3">
                <div className="font-mono tabular text-[32px] leading-none">{d.score}</div>
                <div className="md:mt-2 text-[14px] font-semibold">{d.name}</div>
              </div>
              <figure className="max-md:col-span-2">
                <blockquote className="font-serif italic text-[20px] sm:text-[22px] leading-snug">“{r.before}<span className="mark">{r.marked}</span>{r.after}”</blockquote>
                <figcaption className="mt-2 font-mono text-[12px] text-ink-3">{r.q}</figcaption>
              </figure>
              <p className="max-md:col-span-2 text-[14.5px] text-ink-2 leading-relaxed">{r.note}</p>
            </li>
          )
        })}
      </ul>
      <Link to="/sample-report" className={cn('mt-5 inline-block text-[15px]', textLink)}>Read the full sample report</Link>
    </section>
  )
}

function Faq({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group border-b border-line">
      <summary className="flex items-center justify-between gap-4 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-[15.5px] font-medium">
        {q}
        <Plus size={16} strokeWidth={1.75} className="shrink-0 text-ink-3 group-open:rotate-45 transition-transform" aria-hidden />
      </summary>
      <p className="pb-5 -mt-1 text-[14.5px] text-ink-2 leading-relaxed max-w-xl">{children}</p>
    </details>
  )
}
