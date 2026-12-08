import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { Checkbox, Hint, Label, Segmented, Select, Toggle } from '@/components/ui/primitives'
import { notifPrefs, voices } from '@/data/account'
import { competencies } from '@/data/user'
import { cn } from '@/lib/cn'
import { Block, SaveButton } from './kit'

export function InterviewSection() {
  const [mode, setMode] = useState<'voice' | 'voice-video' | 'text'>('voice')
  const [voice, setVoice] = useState('meera')
  const [playing, setPlaying] = useState<string | null>(null)
  const [pace, setPace] = useState(1)
  const [captions, setCaptions] = useState(true)
  const [difficulty, setDifficulty] = useState<'adaptive' | 'easy' | 'medium' | 'hard'>('adaptive')
  const [followUps, setFollowUps] = useState(true)
  const weakDefault = competencies.filter(c => c.score < c.benchmark).sort((a, b) => (a.score - a.benchmark) - (b.score - b.benchmark)).slice(0, 3).map(c => c.name)
  const [focus, setFocus] = useState<string[]>(weakDefault)
  const [dirty, setDirty] = useState(false)
  const touch = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setDirty(true) }

  useEffect(() => {
    if (!playing) return
    const t = window.setTimeout(() => setPlaying(null), 3200)
    return () => window.clearTimeout(t)
  }, [playing])

  const paceLabel = pace < 0.95 ? 'Slower' : pace > 1.05 ? 'Faster' : 'Normal'

  return (
    <div>
      <Block title="Default mode" description="You can still change this on the setup screen for any single interview.">
        <Segmented value={mode} onChange={touch(setMode)}
          options={[{ value: 'voice', label: 'Voice' }, { value: 'voice-video', label: 'Voice + camera' }, { value: 'text', label: 'Typed answers' }]} />
        <Hint>{mode === 'voice-video' ? 'Camera recordings are only stored if recording consent is on (Privacy & data).' : mode === 'text' ? 'Typed mode skips pace and filler-word feedback in the report.' : 'Recommended. Closest to a real phone screen.'}</Hint>
      </Block>

      <Block title="Interviewer voice" description="Samples play a line from a real question so you can judge clarity.">
        <div role="radiogroup" className="grid gap-2">
          {voices.map(v => (
            <div key={v.id} className={cn('flex items-start gap-3 border rounded-sm px-3.5 py-3 transition-colors', voice === v.id ? 'border-ink bg-surface' : 'border-line hover:border-line-2')}>
              <button role="radio" aria-checked={voice === v.id} onClick={() => touch(setVoice)(v.id)} className="flex-1 text-left flex gap-3">
                <span className={cn('mt-1 size-3.5 rounded-full border shrink-0', voice === v.id ? 'border-ink border-[4px]' : 'border-line-2')} aria-hidden />
                <span>
                  <span className="text-sm font-medium">{v.name}</span>
                  <span className="block text-[13px] text-ink-3">{v.note}</span>
                  {playing === v.id && <span className="block mt-1.5 text-[13px] text-ink-2 italic">"{v.sample}"</span>}
                </span>
              </button>
              <button onClick={() => setPlaying(p => p === v.id ? null : v.id)} aria-label={`${playing === v.id ? 'Stop' : 'Play'} ${v.name} sample`}
                className="inline-flex items-center gap-1.5 h-7 px-2 rounded-xs border border-line-2 text-[12.5px] text-ink-2 hover:text-ink hover:border-ink-3 shrink-0">
                {playing === v.id ? <Pause size={12} strokeWidth={2} /> : <Play size={12} strokeWidth={2} />}
                <span className="font-mono">0:04</span>
              </button>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Speaking pace" description="How fast the interviewer talks. Your own pace is measured separately in the report.">
        <div className="max-w-sm">
          <div className="flex items-center justify-between text-[13px] mb-2">
            <Label htmlFor="pace" className="mb-0">Interviewer pace</Label>
            <span className="font-mono text-ink-2">{pace.toFixed(2)}× · {paceLabel}</span>
          </div>
          <input id="pace" type="range" min={0.8} max={1.25} step={0.05} value={pace} onChange={e => touch(setPace)(Number(e.target.value))} className="w-full accent-ink" />
          <div className="flex justify-between font-mono text-[11px] text-ink-3 mt-1"><span>0.80×</span><span>1.25×</span></div>
        </div>
      </Block>

      <Block title="Language" description="Questions and feedback language.">
        <div className="max-w-xs">
          <Select aria-label="Interview language" defaultValue="en-IN">
            <option value="en-IN">English (India)</option>
            <option disabled>Hindi (not available yet)</option>
            <option disabled>Hinglish (not available yet)</option>
          </Select>
        </div>
        <Hint>Hindi and Hinglish answers are on the list for after placement season. Speech recognition for mixed-language answers isn't accurate enough yet to score fairly.</Hint>
        <div className="mt-3 border-t border-line">
          <Toggle checked={captions} onChange={touch(setCaptions)} label="Show live captions" description="The interviewer's words appear under the question as they speak." />
        </div>
      </Block>

      <Block title="Difficulty" description="Adaptive starts at your current level and moves one step after each answer.">
        <Segmented value={difficulty} onChange={touch(setDifficulty)}
          options={[{ value: 'adaptive', label: 'Adaptive' }, { value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }]} />
        <div className="mt-2 border-t border-line">
          <Toggle checked={followUps} onChange={touch(setFollowUps)} label="Ask follow-up questions" description="Up to 2 per question when your answer is vague or skips a step. Turning this off makes interviews shorter but the report less specific." />
        </div>
      </Block>

      <Block title="Weak-area focus" description="Interviews lean toward these. Pre-selected from your three biggest gaps against the SDE-1 benchmark.">
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
          {competencies.map(c => {
            const gap = c.score - c.benchmark
            return (
              <Checkbox key={c.name} checked={focus.includes(c.name)}
                onChange={e => { setDirty(true); setFocus(f => e.target.checked ? [...f, c.name] : f.filter(x => x !== c.name)) }}
                label={<span className="inline-flex items-center gap-2">{c.name}<span className={cn('font-mono text-[12px]', gap < 0 ? 'text-bad' : 'text-ink-3')}>{c.score}{gap < 0 && ` (${gap})`}</span></span>} />
            )
          })}
        </div>
        <Hint>{focus.length === 0 ? 'Nothing selected: interviews will cover topics evenly.' : `${focus.length} selected. Roughly 60% of questions will come from these.`}</Hint>
        <div className="mt-5"><SaveButton dirty={dirty} onSave={() => setDirty(false)} /></div>
      </Block>
    </div>
  )
}

export function NotificationsSection() {
  const [prefs, setPrefs] = useState(notifPrefs)
  const [quiet, setQuiet] = useState(true)
  const flip = (key: string, ch: 'email' | 'push') => setPrefs(p => p.map(x => x.key === key ? { ...x, [ch]: !x[ch] } : x))

  return (
    <div>
      <Block title="What we send" description="Push notifications go to this browser. There is no mobile app yet.">
        <div className="border border-line rounded-sm overflow-x-auto">
          <table className="w-full text-[13.5px] min-w-[440px]">
            <thead>
              <tr className="bg-paper-2 text-ink-3 text-[12px] text-left">
                <th className="font-medium px-3.5 h-9">Notification</th>
                <th className="font-medium px-3 h-9 w-20 text-center">Email</th>
                <th className="font-medium px-3 h-9 w-20 text-center">Push</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {prefs.map(p => (
                <tr key={p.key}>
                  <td className="px-3.5 py-3">
                    <div className="text-ink">{p.label}</div>
                    <div className="text-[12.5px] text-ink-3">{p.description}</div>
                  </td>
                  {(['email', 'push'] as const).map(ch => (
                    <td key={ch} className="px-3 text-center">
                      <input type="checkbox" className="size-4 accent-ink" checked={p[ch]} onChange={() => flip(p.key, ch)} aria-label={`${p.label} by ${ch}`} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[12.5px] text-ink-3">Receipts and security emails (new sign-in, password change) are always sent.</p>
      </Block>
      <Block title="Quiet hours" description="Push notifications are held and delivered together afterwards.">
        <Toggle checked={quiet} onChange={setQuiet} label={<span>Don't push between <span className="font-mono">10:30 pm</span> and <span className="font-mono">7:30 am</span></span>} description="Asia/Kolkata. Email isn't affected." />
      </Block>
    </div>
  )
}
