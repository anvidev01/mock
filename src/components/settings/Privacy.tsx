import { useState } from 'react'
import { Download, Pause, Play, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Button, Callout, Checkbox, Dialog, Input, Label, Segmented, Select, Toggle } from '@/components/ui/primitives'
import { Meter } from '@/components/ui/charts'
import { consents as consentSeed, dataInventory, recordings as recSeed, recordingStorage, type Retention } from '@/data/account'
import { user } from '@/data/user'
import { cn } from '@/lib/cn'
import { Block, Note } from './kit'

const TODAY = '7 Dec 2026'

export function PrivacySection() {
  const [consents, setConsents] = useState(consentSeed)
  const [format, setFormat] = useState<'json' | 'zip'>('zip')
  const [exportReq, setExportReq] = useState(false)
  const [toDelete, setToDelete] = useState<string[]>([])
  const [deleted, setDeleted] = useState<string[]>([])
  const [confirmData, setConfirmData] = useState(false)
  const [accOpen, setAccOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [accDeleted, setAccDeleted] = useState(false)

  const flip = (key: string, on: boolean) =>
    setConsents(c => c.map(x => x.key === key ? { ...x, on, date: TODAY } : x))

  return (
    <div>
      <Block title="Consent" description="Each one is separate. Turning one off stops it from now on; it doesn't delete what is already stored (use the section below for that).">
        <div className="divide-y divide-line border-y border-line">
          {consents.map(c => (
            <div key={c.key}>
              <Toggle checked={c.on} onChange={v => flip(c.key, v)} label={c.label} description={c.description} />
              <div className="pb-3 -mt-1 font-mono text-[12px] text-ink-3">
                {c.date ? `${c.on ? 'Given' : 'Withdrawn'} ${c.date}` : 'Never given'}
              </div>
            </div>
          ))}
        </div>
        {!consents.find(c => c.key === 'resume')?.on && (
          <Callout tone="warn" className="mt-3">Resume Defense and the ATS check are paused until resume processing is back on.</Callout>
        )}
      </Block>

      <Block title="Export your data" description="Everything we hold about you: profile, resumes, transcripts, reports, scores, consent history. Recordings are included as links valid for 7 days.">
        {!exportReq ? (
          <div className="flex flex-wrap items-center gap-3">
            <Segmented size="sm" value={format} onChange={setFormat}
              options={[{ value: 'zip', label: 'ZIP (files + JSON)' }, { value: 'json', label: 'JSON only' }]} />
            <Button size="sm" onClick={() => setExportReq(true)}><Download size={14} strokeWidth={1.75} /> Request export</Button>
          </div>
        ) : (
          <div className="border border-line rounded-sm px-3.5 py-3 max-w-lg">
            <div className="flex items-center gap-2 text-sm"><Badge tone="info">Preparing</Badge> {format === 'zip' ? 'ZIP archive' : 'JSON file'}, requested {TODAY}</div>
            <p className="mt-1.5 text-[13px] text-ink-3">We'll email {user.email} when it's ready, usually within an hour. The link expires after 7 days.</p>
          </div>
        )}
      </Block>

      <Block title="Delete specific data" description="Scores already in your progress charts stay, but the answers behind them can't be replayed or quoted in reports afterwards.">
        <div className="space-y-2.5">
          {dataInventory.map(d => {
            const gone = deleted.includes(d.key)
            return (
              <div key={d.key} className={cn('flex items-start justify-between gap-3', gone && 'opacity-60')}>
                <Checkbox disabled={gone} checked={toDelete.includes(d.key)}
                  onChange={e => setToDelete(t => e.target.checked ? [...t, d.key] : t.filter(x => x !== d.key))}
                  label={d.label} description={gone ? 'Deleted' : d.detail} />
                <span className="font-mono text-[12.5px] text-ink-3 shrink-0">{gone ? '0 MB' : d.size}</span>
              </div>
            )
          })}
        </div>
        <Button size="sm" variant="danger" className="mt-4" disabled={toDelete.length === 0} onClick={() => setConfirmData(true)}>
          <Trash2 size={14} strokeWidth={1.75} /> Delete selected
        </Button>
      </Block>

      <Block title="Delete account" description="Removes your account and everything above. You have 14 days to change your mind.">
        {accDeleted ? (
          <Callout tone="bad" title="Account scheduled for deletion on 21 Dec 2026">
            Sign in before then and we'll ask if you want to restore it. After 21 Dec, deletion is permanent and invoices are the only thing we keep (required for GST records, 8 years).
          </Callout>
        ) : (
          <Button size="sm" variant="danger" onClick={() => setAccOpen(true)}>Delete my account</Button>
        )}
      </Block>

      <Dialog open={confirmData} onClose={() => setConfirmData(false)} title="Delete selected data?"
        footer={<>
          <Button size="sm" variant="ghost" onClick={() => setConfirmData(false)}>Cancel</Button>
          <Button size="sm" variant="danger" onClick={() => { setDeleted(d => [...d, ...toDelete]); setToDelete([]); setConfirmData(false) }}>Delete now</Button>
        </>}>
        <p>This removes {toDelete.map(k => dataInventory.find(d => d.key === k)?.label.toLowerCase()).join(', ')} right away and from backups within 30 days. It can't be undone.</p>
      </Dialog>

      <Dialog open={accOpen} onClose={() => { setAccOpen(false); setTyped('') }} title="Delete your Mocklingo account" width={520}
        footer={<>
          <Button size="sm" variant="ghost" onClick={() => { setAccOpen(false); setTyped('') }}>Keep account</Button>
          <Button size="sm" variant="danger" disabled={typed !== 'delete my account'} onClick={() => { setAccOpen(false); setAccDeleted(true) }}>Schedule deletion</Button>
        </>}>
        <ul className="list-disc pl-5 space-y-1.5 text-[13.5px]">
          <li>You'll be signed out on every device now.</li>
          <li>For 14 days (until 21 Dec 2026) the account is hidden but recoverable by signing in.</li>
          <li>After that, resumes, transcripts, recordings, reports and scores are permanently deleted.</li>
          <li>Unused pack credits are not refunded. You have none right now.</li>
        </ul>
        <div className="mt-4">
          <Label htmlFor="del-type">Type <span className="font-mono text-ink">delete my account</span> to confirm</Label>
          <Input id="del-type" value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" />
        </div>
      </Dialog>
    </div>
  )
}

const retentionLabel: Record<Retention, string> = { '7': '7 days', '30': '30 days', '90': '90 days', keep: 'Until I delete' }

export function RecordingsSection() {
  const [recs, setRecs] = useState(recSeed)
  const [defaultRet, setDefaultRet] = useState<Retention>('30')
  const [playing, setPlaying] = useState<string | null>(null)
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<string | null>(null)
  const used = recs.reduce((s, r) => s + r.sizeMb, 0)
  const target = recs.find(r => r.id === confirm)

  return (
    <div>
      <Block title="Storage" description="Free and Pro plans both include 1 GB. Transcripts don't count toward it.">
        <div className="max-w-md">
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="font-mono text-ink text-[18px] tabular">{used} MB</span>
            <span className="text-ink-3 font-mono">of {recordingStorage.limitMb} MB</span>
          </div>
          <Meter value={used} max={recordingStorage.limitMb} tone="ink" className="mt-2" label="Recording storage used" />
          <div className="mt-2 text-[12.5px] text-ink-3">{recs.length} recordings. Video is about 4.6 MB a minute at 480p; audio about 0.9 MB.</div>
        </div>
      </Block>

      <Block title="Keep new recordings for" description="Applies to recordings made from now on. You can override it per recording below.">
        <Segmented value={defaultRet} onChange={setDefaultRet}
          options={[{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }, { value: 'keep', label: 'Until I delete' }]} />
      </Block>

      <section className="py-6">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-sm font-semibold">Stored recordings</h2>
          <span className="text-[12.5px] text-ink-3">Deleting a recording keeps its transcript and report.</span>
        </div>
        {recs.length === 0 ? (
          <div className="border border-dashed border-line-2 rounded-md px-6 py-8 text-center text-[13px] text-ink-3">No recordings stored. New interviews will be recorded while recording consent is on.</div>
        ) : (
          <div className="border border-line rounded-sm overflow-x-auto bg-surface">
            <table className="w-full text-[13.5px] md:min-w-[720px]">
              <thead>
                <tr className="bg-paper-2 text-ink-3 text-[12px] text-left">
                  <th className="font-medium px-3.5 h-9">Interview</th>
                  <th className="font-medium px-3 h-9 max-md:hidden">Length</th>
                  <th className="font-medium px-3 h-9 max-md:hidden">Size</th>
                  <th className="font-medium px-3 h-9">Keep for</th>
                  <th className="font-medium px-3 h-9 max-md:hidden">Deleted in</th>
                  <th className="relative px-3 h-9"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recs.map(r => { const daysLeft = r.retention === 'keep' ? null : Math.max(0, Number(r.retention) - r.ageDays); return (
                  <tr key={r.id} className={cn(playing === r.id && 'bg-paper/60')}>
                    <td className="px-3.5 py-2.5">
                      <Link to={`/app/interviews/${r.session}/report`} className="text-ink hover:underline underline-offset-2">{r.title}</Link>
                      <div className="text-[12.5px] text-ink-3">{r.date} · {r.kind}</div>
                      {playing === r.id && (
                        <div className="mt-2 flex items-center gap-2 max-w-xs">
                          <span className="font-mono text-[11.5px] text-ink-2">03:41</span>
                          <Meter value={11} max={100} tone="ink" height={3} label="Playback position" />
                          <span className="font-mono text-[11.5px] text-ink-3">{r.duration}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-3 font-mono text-ink-2 max-md:hidden">{r.duration}</td>
                    <td className="px-3 font-mono text-ink-2 max-md:hidden">{r.sizeMb} MB</td>
                    <td className="px-3 w-40 max-md:w-28">
                      <Select aria-label={`Retention for ${r.title}`} className="h-8 text-[13px]" value={r.retention}
                        onChange={e => {
                          const v = e.target.value as Retention
                          setRecs(x => x.map(y => y.id === r.id ? { ...y, retention: v } : y))
                        }}>
                        {(['7', '30', '90', 'keep'] as Retention[]).map(k => <option key={k} value={k}>{retentionLabel[k]}</option>)}
                      </Select>
                    </td>
                    <td className="px-3 whitespace-nowrap max-md:hidden">
                      {daysLeft === null ? <span className="text-ink-3">Kept</span> : daysLeft === 0 ? <span className="text-bad">Tonight</span>
                        : <span className={cn('font-mono', daysLeft <= 3 ? 'text-bad' : daysLeft <= 7 ? 'text-warn' : 'text-ink-2')}>{daysLeft} {daysLeft === 1 ? 'day' : 'days'}</span>}
                    </td>
                    <td className="px-3">
                      <div className="flex items-center justify-end gap-0.5">
                        <IconBtn label={playing === r.id ? 'Pause' : 'Play'} onClick={() => setPlaying(p => p === r.id ? null : r.id)}>
                          {playing === r.id ? <Pause size={15} strokeWidth={1.75} /> : <Play size={15} strokeWidth={1.75} />}
                        </IconBtn>
                        <IconBtn label="Download" onClick={() => setDownloaded(r.title)}><Download size={15} strokeWidth={1.75} /></IconBtn>
                        <IconBtn label="Delete" onClick={() => setConfirm(r.id)}><Trash2 size={15} strokeWidth={1.75} /></IconBtn>
                      </div>
                    </td>
                  </tr>
                )})}
              </tbody>
            </table>
          </div>
        )}
        {downloaded && <Note tone="info">Preparing "{downloaded}" as MP4. It'll download in a few seconds.</Note>}
      </section>

      <Dialog open={!!target} onClose={() => setConfirm(null)} title="Delete this recording?"
        footer={<>
          <Button size="sm" variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button>
          <Button size="sm" variant="danger" onClick={() => { setRecs(x => x.filter(y => y.id !== confirm)); setConfirm(null) }}>Delete recording</Button>
        </>}>
        {target && <p><span className="text-ink">{target.title}</span> ({target.date}, {target.sizeMb} MB). The transcript and report stay. You won't be able to replay answers from this interview.</p>}
      </Dialog>
    </div>
  )
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="p-1.5 rounded-xs text-ink-3 hover:text-ink hover:bg-paper-2">{children}</button>
  )
}
