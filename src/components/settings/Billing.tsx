import { useState } from 'react'
import { Check, Minus, Lock } from 'lucide-react'
import { Badge, Button, Dialog, Input, Label, Segmented, Select } from '@/components/ui/primitives'
import { Meter } from '@/components/ui/charts'
import { billingHistory, entitlements, packs, planOptions, usage, type PlanOption } from '@/data/account'
import { plan, user } from '@/data/user'
import { cn } from '@/lib/cn'
import { Block, inr, Note } from './kit'

const gstOf = (price: number) => Math.round((price - price / 1.18) * 100) / 100

export function BillingSection() {
  const [checkout, setCheckout] = useState<PlanOption | null>(null)
  const [bought, setBought] = useState<string | null>(null)
  const [invoice, setInvoice] = useState<string | null>(null)
  const [cycle, setCycle] = useState<'month' | 'year'>('year')
  const pro = planOptions.find(p => p.id === (cycle === 'year' ? 'pro-year' : 'pro-month'))!
  const pass = planOptions.find(p => p.id === 'pass')!

  return (
    <div>
      <Block title="Current plan" description={`On ${plan.tier} since ${user.joined}. Nothing renews automatically on Free.`}>
        <div className="border border-line rounded-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-line">
            <div className="flex items-center gap-2"><span className="text-[15px] font-semibold">{plan.tier}</span><Badge tone="outline">₹0</Badge></div>
            <span className="text-[13px] text-ink-3">Monthly limits reset <span className="font-mono text-ink-2">{plan.resetsOn}</span></span>
          </div>
          <div className="divide-y divide-line">
            {usage.map(u => {
              const full = u.limit > 0 && u.used >= u.limit
              return (
                <div key={u.label} className="grid grid-cols-[1fr_auto] sm:grid-cols-[11rem_1fr_auto] items-center gap-x-4 gap-y-1.5 px-4 py-2.5">
                  <span className="text-[13.5px]">{u.label}</span>
                  <span className="font-mono text-[13px] tabular text-ink-2 sm:order-3 text-right">{u.limit === 0 ? '0' : `${u.used} of ${u.limit}`}</span>
                  <div className="col-span-2 sm:col-span-1 sm:order-2 flex items-center gap-3">
                    {u.limit > 0 ? <Meter value={u.used} max={u.limit} tone={full ? 'warn' : 'ink'} height={4} label={u.label} className="max-w-56" /> : <div className="h-1 w-full max-w-56 rounded-full hatch" />}
                    <span className={cn('text-[12px] whitespace-nowrap', full ? 'text-warn' : 'text-ink-3')}>{full ? (u.note ? 'Used up · ' : 'Used up') : ''}{u.note}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        {bought && <Note>Payment received. {bought} is active and the GST invoice was emailed to {user.email}.</Note>}
      </Block>

      <Block title="Upgrade" description="Prices include 18% GST. Placement Pass and packs are one-time payments.">
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-3">
          <div className="border border-ink rounded-sm p-4 bg-surface">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">Pro</span>
              <Segmented size="sm" value={cycle} onChange={setCycle} options={[{ value: 'month', label: 'Monthly' }, { value: 'year', label: 'Yearly' }]} />
            </div>
            <div className="mt-3 flex items-baseline gap-1"><span className="font-mono text-[26px] tabular">{inr(pro.price)}</span><span className="text-[13px] text-ink-3">{pro.per}</span></div>
            {pro.sub && <div className="text-[12.5px] text-good mt-0.5">{pro.sub}</div>}
            <ul className="mt-3 space-y-1.5 text-[13px] text-ink-2">
              {[...planOptions[0].lines, ...(cycle === 'year' ? pro.lines.slice(1) : [])].map(l => <li key={l} className="flex gap-2"><Check size={14} strokeWidth={2} className="mt-0.5 text-ink-3 shrink-0" />{l}</li>)}
            </ul>
            <Button variant="primary" size="sm" className="mt-4 w-full sm:w-auto" onClick={() => setCheckout(pro)}>Upgrade to Pro</Button>
          </div>
          <div className="border border-line rounded-sm p-4">
            <span className="text-sm font-semibold">{pass.name}</span>
            <div className="mt-3 flex items-baseline gap-1"><span className="font-mono text-[26px] tabular">{inr(pass.price)}</span><span className="text-[13px] text-ink-3">{pass.per}</span></div>
            <div className="text-[12.5px] text-ink-3 mt-0.5">{pass.sub}</div>
            <ul className="mt-3 space-y-1.5 text-[13px] text-ink-2">
              {pass.lines.map(l => <li key={l} className="flex gap-2"><Check size={14} strokeWidth={2} className="mt-0.5 text-ink-3 shrink-0" />{l}</li>)}
            </ul>
            <Button size="sm" className="mt-4" onClick={() => setCheckout(pass)}>Buy Placement Pass</Button>
          </div>
        </div>
        <div className="mt-3 border border-line rounded-sm divide-y divide-line">
          <div className="px-4 py-2 eyebrow bg-paper-2">Or top up without a subscription</div>
          {packs.map(p => (
            <div key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
              <div className="flex-1 min-w-40">
                <div className="text-[13.5px] font-medium">{p.name}</div>
                <div className="text-[12.5px] text-ink-3">{p.sub} · {p.lines[0]}</div>
              </div>
              <span className="font-mono tabular">{inr(p.price)}</span>
              <Button size="sm" onClick={() => setCheckout(p)}>Buy</Button>
            </div>
          ))}
        </div>
      </Block>

      <Block title="What your plan includes">
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-[13.5px]">
          {entitlements.map(e => (
            <li key={e.label} className="flex items-start gap-2">
              {e.state === 'included' ? <Check size={15} strokeWidth={2} className="mt-0.5 text-good shrink-0" />
                : e.state === 'limited' ? <Minus size={15} strokeWidth={2} className="mt-0.5 text-warn shrink-0" />
                : <Lock size={14} strokeWidth={1.75} className="mt-0.5 text-ink-3 shrink-0" />}
              <span className={cn(e.state === 'pro' && 'text-ink-3')}>
                {e.label}
                {e.state === 'limited' && <span className="text-ink-3"> (limited on Free)</span>}
                {e.state === 'pro' && <span> (Pro)</span>}
              </span>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Billing history" description="GST invoices are issued in your name. Add a GSTIN if your college or employer reimburses.">
        <div className="border border-line rounded-sm overflow-x-auto">
          <table className="w-full text-[13.5px] min-w-[560px]">
            <thead>
              <tr className="bg-paper-2 text-ink-3 text-[12px] text-left">
                <th className="font-medium px-3.5 h-9">Item</th><th className="font-medium px-3 h-9">Date</th>
                <th className="font-medium px-3 h-9 text-right">Amount</th><th className="font-medium px-3 h-9">Status</th><th className="relative px-3 h-9"><span className="sr-only">Invoice</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {billingHistory.map(b => (
                <tr key={b.id}>
                  <td className="px-3.5 py-2.5"><div>{b.item}</div><div className="text-[12px] text-ink-3 font-mono">{b.id}</div></td>
                  <td className="px-3 whitespace-nowrap text-ink-2">{b.date}</td>
                  <td className="px-3 text-right font-mono whitespace-nowrap">{inr(b.amount)}<div className="text-[11.5px] text-ink-3">incl. GST {inr(b.gst)}</div></td>
                  <td className="px-3"><Badge tone="good">{b.status}</Badge></td>
                  <td className="px-3 text-right"><Button size="sm" variant="link" onClick={() => setInvoice(b.id)}>Invoice (PDF)</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {invoice && <Note tone="info">{invoice}.pdf downloaded.</Note>}
      </Block>

      <Block title="Payment method" description="We don't store card numbers. Saved UPI IDs can be removed any time.">
        <div className="flex flex-wrap items-center justify-between gap-3 border border-line rounded-sm px-3.5 py-3 max-w-xl">
          <div>
            <div className="text-sm">UPI · <span className="font-mono">ananya@okaxis</span></div>
            <div className="text-[12.5px] text-ink-3">Used on 2 Nov 2026</div>
          </div>
          <Button size="sm" variant="ghost">Remove</Button>
        </div>
      </Block>

      <CheckoutDialog item={checkout} onClose={() => setCheckout(null)} onPaid={name => { setBought(name); setCheckout(null) }} />
    </div>
  )
}

function CheckoutDialog({ item, onClose, onPaid }: { item: PlanOption | null; onClose: () => void; onPaid: (name: string) => void }) {
  const [method, setMethod] = useState<'upi' | 'card' | 'netbanking'>('upi')
  const [upi, setUpi] = useState('ananya@okaxis')
  const [gstin, setGstin] = useState('')
  const [step, setStep] = useState<'form' | 'waiting'>('form')
  if (!item) return null
  const gst = gstOf(item.price)
  const close = () => { setStep('form'); onClose() }

  return (
    <Dialog open onClose={close} title={`Checkout · ${item.name}`} width={500}
      footer={step === 'form' ? <>
        <Button size="sm" variant="ghost" onClick={close}>Cancel</Button>
        <Button size="sm" variant="primary" onClick={() => setStep('waiting')}>Pay {inr(item.price)}</Button>
      </> : <>
        <Button size="sm" variant="ghost" onClick={() => setStep('form')}>Back</Button>
        <Button size="sm" variant="primary" onClick={() => { setStep('form'); onPaid(item.name) }}>I've approved it</Button>
      </>}>
      {step === 'form' ? (
        <div className="space-y-4">
          <table className="w-full text-[13.5px]">
            <tbody>
              <tr><td className="py-1 text-ink-3">{item.name.replace(/, (monthly|yearly)$/, "")} · {inr(item.price)} {item.per.replace("/", "/ ")}</td><td className="py-1 text-right font-mono">{inr(Math.round((item.price - gst) * 100) / 100)}</td></tr>
              <tr><td className="py-1 text-ink-3">IGST 18%</td><td className="py-1 text-right font-mono">{inr(gst)}</td></tr>
              <tr className="border-t border-line"><td className="pt-2 text-ink font-medium">Total</td><td className="pt-2 text-right font-mono text-ink">{inr(item.price)}</td></tr>
            </tbody>
          </table>
          <div>
            <Label>Pay with</Label>
            <Segmented value={method} onChange={setMethod} options={[{ value: 'upi', label: 'UPI' }, { value: 'card', label: 'Card' }, { value: 'netbanking', label: 'Netbanking' }]} />
          </div>
          {method === 'upi' && <div><Label htmlFor="co-upi">UPI ID</Label><Input id="co-upi" className="font-mono" value={upi} onChange={e => setUpi(e.target.value)} /></div>}
          {method === 'card' && (
            <div className="grid grid-cols-[1fr_5.5rem_4.5rem] gap-2">
              <div><Label htmlFor="co-card">Card number</Label><Input id="co-card" className="font-mono" placeholder="0000 0000 0000 0000" inputMode="numeric" /></div>
              <div><Label htmlFor="co-exp">Expiry</Label><Input id="co-exp" className="font-mono" placeholder="MM/YY" /></div>
              <div><Label htmlFor="co-cvv">CVV</Label><Input id="co-cvv" className="font-mono" placeholder="•••" /></div>
            </div>
          )}
          {method === 'netbanking' && (
            <div><Label htmlFor="co-bank">Bank</Label>
              <Select id="co-bank" defaultValue="">
                <option value="" disabled>Choose your bank</option>
                {['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank', 'Bank of Maharashtra'].map(b => <option key={b}>{b}</option>)}
              </Select>
            </div>
          )}
          <div><Label htmlFor="co-gst">GSTIN (optional)</Label><Input id="co-gst" className="font-mono uppercase" placeholder="27ABCDE1234F1Z5" value={gstin} onChange={e => setGstin(e.target.value)} /></div>
          <p className="text-[12.5px] text-ink-3">Payments processed by our payment partner. You'll get a GST invoice by email. {item.id.startsWith('pro') ? 'Cancel any time from this page; you keep Pro until the end of the period.' : 'One-time payment, nothing renews.'}</p>
        </div>
      ) : (
        <div className="py-2">
          <div className="flex items-center gap-2"><span className="size-2 rounded-full bg-signal animate-pulse" aria-hidden /><span className="text-ink">Waiting for approval</span></div>
          <p className="mt-2">{method === 'upi' ? <>A collect request for <span className="font-mono">{inr(item.price)}</span> was sent to <span className="font-mono">{upi}</span>. Approve it in your UPI app within 5 minutes.</> : method === 'card' ? 'Complete the OTP step from your bank in the window that opened.' : 'Finish signing in on your bank\'s page in the window that opened.'}</p>
        </div>
      )}
    </Dialog>
  )
}
