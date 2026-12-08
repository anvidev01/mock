import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Mic, Volume2 } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Button, Panel } from '@/components/ui/primitives'
import { LevelMeter } from '@/components/interview/shared'
import { canRecogniseSpeech } from '@/components/interview/quickStart'
import type { InterviewState } from '@/lib/api'
import { useApi } from '@/lib/useApi'

/** Optional mic and speaker check between setup and the live room. Nothing here is recorded or uploaded. */
export default function DeviceCheck() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const id = params.get('id')
  const { data } = useApi<InterviewState>(`/interviews/${id}`)
  const iv = data?.interview
  const voice = iv?.mode !== 'text'

  const [mic, setMic] = useState<'off' | 'on' | 'denied'>('off')
  const [level, setLevel] = useState(0)
  const [heard, setHeard] = useState(false)
  const stop = useRef<() => void>(() => {})
  useEffect(() => () => stop.current(), [])

  async function testMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new AudioContext()
      const an = ctx.createAnalyser(); an.fftSize = 512
      ctx.createMediaStreamSource(stream).connect(an)
      const buf = new Uint8Array(an.fftSize)
      let live = true
      const loop = () => {
        if (!live) return
        an.getByteTimeDomainData(buf)
        let sum = 0
        for (const v of buf) sum += ((v - 128) / 128) ** 2
        const l = Math.min(1, Math.sqrt(sum / buf.length) * 4)
        setLevel(l); if (l > 0.12) setHeard(true)
        requestAnimationFrame(loop)
      }
      stop.current = () => { live = false; stream.getTracks().forEach(t => t.stop()); void ctx.close() }
      setMic('on'); loop()
    } catch { setMic('denied') }
  }
  function testSpeaker() {
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(new SpeechSynthesisUtterance('This is how the interviewer will sound.'))
  }
  const go = () => { stop.current(); nav('/app/interviews/live' + window.location.search) }

  return (
    <div className="min-h-dvh bg-paper">
      <header className="h-14 border-b border-line flex items-center gap-4 px-4 md:px-8">
        <Logo to="/app" />
        <Link to="/app/interviews/new" className="ml-auto inline-flex items-center gap-1.5 text-[13px] text-ink-2 hover:text-ink">
          <ArrowLeft size={14} strokeWidth={1.75} /> Back to setup
        </Link>
      </header>
      <main className="max-w-[560px] mx-auto px-4 py-8 md:py-14">
        <h1 className="text-[28px] font-semibold leading-tight">{voice ? 'Check your mic, then start' : 'Ready when you are'}</h1>
        <p className="mt-2 text-[14px] text-ink-2">{iv ? `${iv.type} · ${iv.durationMinutes} min · ${iv.difficulty} · ${voice ? 'voice' : 'text'}` : ' '}</p>

        {voice ? (
          <Panel className="mt-6 divide-y divide-line">
            <div className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="text-[14px] font-semibold">Microphone</div>
                <span className="text-[12.5px] text-ink-3" role="status">{mic === 'denied' ? 'No access' : heard ? 'Picking you up' : mic === 'on' ? 'Say something' : 'Not tested'}</span>
              </div>
              <LevelMeter level={level} className="mt-3" />
              {mic === 'off' && <Button size="sm" className="mt-3" onClick={testMic}><Mic size={14} /> Test microphone</Button>}
              {mic === 'denied' && <p className="mt-3 text-[13px] text-bad">The browser blocked the microphone. Allow it from the address bar, or type your answers in the room.</p>}
              {!canRecogniseSpeech && <p className="mt-3 text-[13px] text-warn">This browser has no speech recognition. Use Chrome for voice, or type your answers.</p>}
            </div>
            <div className="p-5 flex items-center justify-between gap-3">
              <div><div className="text-[14px] font-semibold">Speaker</div><div className="text-[13px] text-ink-3">The interviewer reads each question aloud.</div></div>
              <Button size="sm" onClick={testSpeaker}><Volume2 size={14} /> Play sample</Button>
            </div>
          </Panel>
        ) : <p className="mt-6 text-[14px] text-ink-2">This is a typed interview, so there is nothing to test.</p>}

        <Button variant="primary" size="lg" className="w-full mt-5" onClick={go}>Start interview</Button>
        <p className="mt-3 text-[12.5px] text-ink-3">The clock starts when you enter, and you can pause it.{voice && ' Mocklingo saves the text of your answers, not audio. Chrome may process speech on Google’s servers to transcribe it.'}</p>
      </main>
    </div>
  )
}
