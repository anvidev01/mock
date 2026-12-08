import { useState } from 'react'
import { Check, ChevronDown, Minus } from 'lucide-react'
import { Badge, ButtonLink, Segmented } from '@/components/ui/primitives'
import { comparison, faq, plans, type Billing } from '@/data/marketing'
import { prices } from '@/data/plans'
import { cn } from '@/lib/cn'

const wrap = 'mx-auto max-w-[1160px] px-5 md:px-8'
const inr = (n: number) => '₹' + n.toLocaleString('en-IN')

export default function Pricing() {
  const [billing, setBilling] = useState<Billing>('monthly')
  const [tier, setTier] = useState<'free' | 'pro' | 'pass'>('pro')
  const yearlySaving = prices.proMonthly * 12 - prices.proYearly

  return (
    <div className={cn(wrap, 'pt-10 md:pt-16')}>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-[40px] sm:text-[56px] leading-[1.02] font-bold tracking-[-0.035em]">Free to practise today.</h1>
          <p className="mt-4 text-[16px] text-ink-2 max-w-xl leading-relaxed">
            <span className="mark font-medium text-ink">Paid plans aren’t open yet.</span> You cannot pay for anything on this site. The paid prices below are planned and may change.
          </p>
        </div>
        <div className="flex flex-col md:items-end gap-2 shrink-0">
          <Segmented<Billing> className="self-start md:self-end" value={billing} onChange={setBilling}
            options={[{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }]} />
          <span className="text-[12.5px] text-ink-3">
            {billing === 'yearly' ? `Planned yearly Pro is ${inr(yearlySaving)} less than 12 months` : 'Changes the planned Pro price'}
          </span>
        </div>
      </div>

      <div className="mt-10 grid md:grid-cols-[1.15fr_1fr_1fr] border border-line rounded-lg bg-surface overflow-hidden">
        {plans.map((p, i) => {
          const open = p.id === 'free'
          return (
            <div key={p.id} className={cn('flex flex-col px-6 py-7', i > 0 && 'border-t md:border-t-0 md:border-l border-line', !open && 'bg-paper')}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[18px] font-bold">{p.name}</h2>
                <Badge tone={open ? 'good' : 'outline'}>{open ? 'Open now' : 'Planned'}</Badge>
              </div>
              <p className="mt-2 text-[13.5px] text-ink-3 md:min-h-[40px]">{p.blurb}</p>
              <div className="mt-5 flex items-baseline gap-2">
                <span className={cn('font-mono text-[34px] leading-none tabular', !open && 'text-ink-2')}>{inr(p.price[billing])}</span>
                <span className="text-[13px] text-ink-3">{p.unit[billing]}</span>
              </div>
              <ButtonLink to="/signup" variant={open ? 'primary' : 'secondary'} size="lg" className="mt-6 w-full">Start free</ButtonLink>
              <ul className="mt-6 space-y-2.5 text-[14px]">
                {p.features.map(f => (
                  <li key={f} className="flex gap-2.5">
                    <Check size={15} strokeWidth={1.75} className="mt-0.5 shrink-0 text-ink-3" aria-hidden />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-[13px] text-ink-3">Start free creates a Free account. It does not reserve or charge for a paid plan.</p>

      {/* Comparison */}
      <section className="mt-20">
        <h2 className="text-[24px] font-bold">Compare plans</h2>
        <p className="mt-1 text-[14px] text-ink-3">Pro and Placement Pass columns describe planned plans that cannot be bought yet.</p>
        <div className="md:hidden mt-5">
          <Segmented<'free' | 'pro' | 'pass'> value={tier} onChange={setTier} options={[{ value: 'free', label: 'Free' }, { value: 'pro', label: 'Pro' }, { value: 'pass', label: 'Placement Pass' }]} />
          {comparison.map(g => (
            <div key={g.group}>
              <h3 className="pt-6 pb-2 text-[13px] font-semibold border-b border-ink">{g.group}</h3>
              <dl>
                {g.rows.map(r => (
                  <div key={r.label} className="grid grid-cols-[1fr_auto] gap-3 py-2.5 border-b border-line text-[13.5px]">
                    <dt className="text-ink-2">{r.label}</dt>
                    <dd className="text-right"><CellView v={r[tier]} /></dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
        <div className="mt-6 max-md:hidden">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="bg-paper-2 text-ink-3 text-[12px] text-left">
                <th className="font-normal py-2.5 px-3 w-[40%]">Feature</th>
                <th className="font-normal py-2.5 px-3">Free</th>
                <th className="font-normal py-2.5 px-3 text-ink">Pro (planned)</th>
                <th className="font-normal py-2.5 px-3">Placement Pass (planned)</th>
              </tr>
            </thead>
            {comparison.map(g => (
              <tbody key={g.group}>
                <tr>
                  <th colSpan={4} className="text-left pt-6 pb-2 px-3 text-[13px] font-semibold border-b border-ink">{g.group}</th>
                </tr>
                {g.rows.map(r => (
                  <tr key={r.label} className="border-b border-line">
                    <td className="py-2.5 px-3 text-ink-2">{r.label}</td>
                    {[r.free, r.pro, r.pass].map((c, i) => (
                      <td key={i} className="py-2.5 px-3"><CellView v={c} /></td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      <section className="mt-20 grid lg:grid-cols-[1fr_1.7fr] gap-x-14 gap-y-5">
        <h2 className="text-[24px] font-bold">Questions about plans</h2>
        <div className="border-t border-ink">
          {faq.map((f, i) => <FaqItem key={f.q} q={f.q} a={f.a} defaultOpen={i === 0} />)}
        </div>
      </section>
    </div>
  )
}

function CellView({ v }: { v: string | boolean }) {
  if (v === true) return <Check size={16} strokeWidth={2} className="text-good" aria-label="Included" />
  if (v === false) return <Minus size={16} strokeWidth={1.75} className="text-ink-3" aria-label="Not included" />
  return <span>{v}</span>
}

function FaqItem({ q, a, defaultOpen }: { q: string; a: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen)
  return (
    <div className="border-b border-line">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 py-4 text-left text-[15px] font-medium hover:text-ink-2">
        {q}
        <ChevronDown size={16} strokeWidth={1.75} className={cn('shrink-0 text-ink-3 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && <p className="pb-5 -mt-1 text-[14.5px] text-ink-2 leading-relaxed max-w-2xl">{a}</p>}
    </div>
  )
}
