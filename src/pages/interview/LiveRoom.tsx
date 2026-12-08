import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { LoaderCircle, Mic, MicOff, Pause, Play, Square, Volume2, VolumeX } from 'lucide-react'
import { Button, Callout, Dialog } from '@/components/ui/primitives'
import { ErrorNote } from '@/components/app/kit'
import { VoiceVisual, type VoiceState } from '@/components/interview/shared'
import { cn } from '@/lib/cn'
import { api, type InterviewState } from '@/lib/api'

/* Minimal Web Speech typings (not in lib.dom for all TS versions). */
interface SRResult { isFinal: boolean; 0: { transcript: string } }
interface SREvent { resultIndex: number; results: ArrayLike<SRResult> }
interface SR { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: SREvent) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null }
type SRCtor = new () => SR
const SpeechRec: SRCtor | undefined = typeof window !== 'undefined'
  ? ((window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor }).SpeechRecognition
    ?? (window as unknown as { webkitSpeechRecognition?: SRCtor }).webkitSpeechRecognition)
  : undefined
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function LiveRoom() {
  const [wide] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  const [params] = useSearchParams()
  const id = params.get('id')
  const nav = useNavigate()
  const [state, setState] = useState<InterviewState | null>(null)
  const [phase, setPhase] = useState<'loading' | 'starting' | 'ready' | 'sending' | 'ending'>('loading')
  const [error, setError] = useState<unknown>(null)
  const [answer, setAnswer] = useState('')
  const [interim, setInterim] = useState('')
  const [listening, setListening] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)
  const [tts, setTts] = useState(true)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const recRef = useRef<SR | null>(null)
  const spokenRef = useRef<string | null>(null)

  const iv = state?.interview
  const q = state?.currentQuestion
  const voice = iv?.mode !== 'text'
  const answered = state?.turns.filter(t => t.answer).length ?? 0

  const inflight = useRef(false)
  const load = useCallback(async () => {
    // StrictMode runs effects twice in dev; never call /start twice in parallel.
    if (!id || inflight.current) return
    inflight.current = true
    setError(null)
    try {
      let s = await api.get<InterviewState>(`/interviews/${id}`)
      if (s.interview.status === 'completed') { nav(`/app/interviews/${id}/report`, { replace: true }); return }
      if (s.interview.status === 'created') {
        setPhase('starting')
        s = await api.post<InterviewState>(`/interviews/${id}/start`)
      }
      setState(s); setPhase('ready')
    } catch (e) { setError(e); setPhase('ready') }
    inflight.current = false
  }, [id, nav])
  useEffect(() => { void load() }, [load])

  // Local clock from the server's active seconds.
  useEffect(() => {
    if (!iv) return
    setElapsed(iv.activeSeconds)
    if (iv.status !== 'in_progress') return
    const t = setInterval(() => setElapsed(e => e + 1), 1000)
    return () => clearInterval(t)
  }, [iv])

  // Speak each new question once.
  useEffect(() => {
    if (!q || !canSpeak || !tts || !voice || iv?.status !== 'in_progress' || spokenRef.current === q.id) return
    spokenRef.current = q.id
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(q.question)
    u.rate = 1
    u.onstart = () => setSpeaking(true)
    u.onend = u.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(u)
  }, [q, tts, voice, iv?.status])
  useEffect(() => () => { if (canSpeak) window.speechSynthesis.cancel(); recRef.current?.stop() }, [])

  function stopListening() { recRef.current?.stop(); recRef.current = null; setListening(false); setInterim('') }
  function startListening() {
    if (!SpeechRec) return
    if (canSpeak) window.speechSynthesis.cancel()
    setMicError(null)
    const rec = new SpeechRec()
    rec.lang = 'en-IN'; rec.continuous = true; rec.interimResults = true
    rec.onresult = (e) => {
      let finalText = '', interimText = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) finalText += r[0].transcript; else interimText += r[0].transcript
      }
      if (finalText) setAnswer(a => (a ? a.trimEnd() + ' ' : '') + finalText.trim())
      setInterim(interimText)
    }
    rec.onerror = (e) => { setMicError(e.error === 'not-allowed' ? 'Microphone permission was denied. Type your answer instead.' : `Speech recognition error: ${e.error}. Type your answer instead.`) }
    rec.onend = () => { setListening(false); setInterim('') }
    try { rec.start(); recRef.current = rec; setListening(true) } catch { setMicError('Could not start speech recognition.') }
  }

  async function submit() {
    if (!id || !answer.trim()) return
    stopListening()
    setPhase('sending'); setError(null)
    try {
      const s = await api.post<InterviewState>(`/interviews/${id}/answer`, { answer: answer.trim() })
      setAnswer('')
      if (s.done) { nav(`/app/interviews/${id}/report`); return }
      setState(s); setPhase('ready')
    } catch (e) { setError(e); setPhase('ready') }
  }

  async function togglePause() {
    if (!id || !iv) return
    stopListening(); if (canSpeak) window.speechSynthesis.cancel()
    try { setState(await api.post<InterviewState>(`/interviews/${id}/${iv.status === 'paused' ? 'resume' : 'pause'}`)) } catch (e) { setError(e) }
  }

  async function end() {
    if (!id) return
    stopListening(); if (canSpeak) window.speechSynthesis.cancel()
    setConfirmEnd(false); setPhase('ending')
    try {
      if (answered > 0) nav(`/app/interviews/${id}/report`)
      else { await api.post(`/interviews/${id}/abandon`); nav('/app/interviews') }
    } catch (e) { setError(e); setPhase('ready') }
  }

  if (!id) return <div className="p-10 text-center text-[14px]">No interview selected. <Link to="/app/interviews/new" className="underline">Set one up</Link>.</div>

  const paused = iv?.status === 'paused'
  const ended = iv && (iv.status === 'completed' || iv.status === 'abandoned')
  const busy = phase === 'loading' || phase === 'starting' || phase === 'sending' || phase === 'ending'
  const voiceState: VoiceState = busy ? 'thinking' : listening ? 'listening' : speaking && tts && !paused ? 'speaking' : 'idle'
  const done = state?.turns.filter(t => t.answer) ?? []
  const ctl = 'inline-flex items-center justify-center gap-1.5 h-9 min-w-9 px-2.5 sm:px-3 rounded-sm border border-room-line text-[13px] text-white/85 hover:bg-room-2 disabled:opacity-40'
  return (
    <div className="min-h-dvh bg-room text-white flex flex-col">
      <header className="min-h-14 flex items-center gap-2 sm:gap-3 px-3 sm:px-5 border-b border-room-line">
        <Link to="/app" className="hidden md:block font-display font-semibold text-[15px]">mocklingo</Link>
        <div className="min-w-0 leading-tight md:border-l md:border-room-line md:pl-3">
          <div className="text-[13px] font-medium truncate">{iv?.type ?? 'Interview'}</div>
          {iv && <div className="text-[12px] text-white/55 truncate">{paused ? 'Paused' : <span className="capitalize">{iv.difficulty}</span>}</div>}
        </div>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {iv && <span className="flex items-center gap-2 font-mono text-[13px] tabular-nums mr-1" aria-label="Elapsed time">
            <span className={cn('size-2 rounded-full', iv.status === 'in_progress' ? 'bg-signal' : 'bg-white/30')} aria-hidden />
            {mmss(elapsed)}<span className="hidden sm:inline text-white/45">/ {mmss(iv.durationMinutes * 60)}</span></span>}
          {voice && canSpeak && <button type="button" className={ctl} onClick={() => { setTts(t => !t); setSpeaking(false); window.speechSynthesis.cancel() }} aria-label={tts ? 'Mute interviewer voice' : 'Unmute interviewer voice'}>{tts ? <Volume2 size={15} /> : <VolumeX size={15} />}</button>}
          {iv && !ended && <button type="button" className={ctl} onClick={togglePause} disabled={phase !== 'ready'} aria-label={paused ? 'Resume' : 'Pause'}>{paused ? <Play size={14} /> : <Pause size={14} />}<span className="hidden sm:inline">{paused ? 'Resume' : 'Pause'}</span></button>}
          {iv && !ended && <button type="button" className={cn(ctl, 'border-signal bg-signal text-white hover:bg-signal-2')} onClick={() => setConfirmEnd(true)} disabled={phase === 'ending'}><Square size={12} fill="currentColor" /> End</button>}
        </div>
      </header>
      {iv && <div className="h-0.5 bg-room-line" aria-hidden><div className="h-full bg-mark transition-[width]" style={{ width: `${Math.min(100, (done.length / iv.maxQuestions) * 100)}%` }} /></div>}

      <div className="flex-1 w-full max-w-[1180px] mx-auto grid lg:grid-cols-[minmax(0,1fr)_320px] gap-8 lg:gap-12 px-4 sm:px-6 py-6 sm:py-10">
        <main className="min-w-0 flex flex-col">
          <ErrorNote error={error} onRetry={!state ? load : undefined} className="mb-5" />
          {!ended && <VoiceVisual state={voiceState} />}
          {(phase === 'loading' || phase === 'starting') && <p className="mt-8 text-[18px] text-white/70">{phase === 'starting' ? 'Preparing your interview from your resume and JD…' : 'Loading…'}</p>}
          {phase === 'ending' && <p className="mt-8 text-[18px] text-white/70">Ending interview…</p>}
          {ended && <Callout tone="neutral" title="This interview has ended">{state?.reportId || iv?.status === 'completed' ? <Link className="underline" to={`/app/interviews/${id}/report`}>Open the report</Link> : <Link className="underline" to="/app/interviews/new">Start a new one</Link>}</Callout>}

          {state && !ended && phase !== 'ending' && (
            <>
              <div className="mt-7 text-[12.5px] text-white/55">Question {state.turns.length} of up to {iv!.maxQuestions}{q?.kind === 'follow_up' ? ' · follow-up' : ''}{q?.topic ? ` · ${q.topic}` : ''}</div>
              {q ? <h1 data-testid="question" className={cn('mt-2 font-medium leading-[1.25] text-balance', q.question.length > 180 ? 'text-[21px] sm:text-[26px]' : 'text-[24px] sm:text-[32px]')}>{q.question}</h1>
                : <p className="mt-2 text-white/60">No open question. You can end the interview to get your report.</p>}
              {q?.reason && <p className="mt-3 text-[13px] text-white/55">Why this question: {q.reason}</p>}

              {paused ? (
                <div className="mt-8 rounded-md border border-room-line bg-room-2 p-5">
                  <div className="font-semibold">Paused</div>
                  <p className="mt-1 text-[13.5px] text-white/65">The clock is stopped. Resume when you are ready.</p>
                </div>
              ) : q && (
                <div className="pt-8">
                  {voice && !SpeechRec && <p className="mb-3 text-[12.5px] text-white/60">Speech recognition is not available in this browser (use Chrome for voice). Type your answer below.</p>}
                  {micError && <p role="alert" className="mb-3 text-[13px] text-mark">{micError}</p>}
                  <div className={cn('rounded-md border bg-room-2 focus-within:border-white/40', listening ? 'border-signal' : 'border-room-line')}>
                    <label htmlFor="answer" className="block px-4 pt-3 text-[12.5px] text-white/55">Your answer</label>
                    <textarea id="answer" rows={6} value={answer + (interim ? (answer ? ' ' : '') + interim : '')} onChange={e => { setAnswer(e.target.value); setInterim('') }}
                      onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && phase === 'ready') void submit() }}
                      placeholder={voice ? 'Speak, or type. You can edit the words before submitting.' : 'Type your answer as you would say it'} disabled={phase !== 'ready'}
                      className="w-full resize-y bg-transparent px-4 py-2 text-[15px] leading-relaxed text-white placeholder:text-white/35 focus:outline-none focus-visible:outline-none disabled:opacity-60" />
                    <div className="flex flex-wrap items-center gap-2 p-2.5 border-t border-room-line">
                      {voice && SpeechRec && (
                        <button type="button" className={cn(ctl, 'h-11', listening && 'border-signal text-white')} onClick={listening ? stopListening : startListening} disabled={phase !== 'ready'}>
                          {listening ? <><MicOff size={15} /> Stop listening</> : <><Mic size={15} /> Speak your answer</>}
                        </button>
                      )}
                      <span className="px-1.5 text-[12px] text-white/50">{done.length} answered</span>
                      <button type="button" onClick={submit} disabled={phase !== 'ready' || !answer.trim()}
                        className="ml-auto inline-flex items-center gap-2 h-11 px-5 rounded-sm bg-mark text-ink font-semibold text-[14px] hover:bg-mark-soft disabled:bg-room-line disabled:text-white/40">
                        {phase === 'sending' ? <><LoaderCircle size={14} className="animate-spin" /> Thinking…</> : 'Submit answer'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>

        <aside aria-label="Transcript" className="lg:border-l lg:border-room-line lg:pl-6 min-w-0">
          <details open={wide || undefined} className="text-[13px]">
            <summary className="cursor-pointer text-white/70 font-medium">Transcript so far{done.length > 0 && ` (${done.length})`}</summary>
            {done.length === 0 ? <p className="mt-3 text-white/45">Your answers appear here as you submit them.</p> : (
              <ol className="mt-4 space-y-5 lg:max-h-[calc(100dvh-200px)] overflow-y-auto scroll-thin">
                {done.map(t => <li key={t.id}><div className="text-white/55">{t.question}</div><div className="mt-1.5 font-serif italic text-[15px] leading-snug text-white/90">{t.answer}</div></li>)}
              </ol>
            )}
          </details>
        </aside>
      </div>

      <Dialog open={confirmEnd} onClose={() => setConfirmEnd(false)} title="End the interview?"
        footer={<><Button onClick={() => setConfirmEnd(false)}>Keep going</Button><Button variant="primary" onClick={end}>{answered > 0 ? 'End and get report' : 'End without a report'}</Button></>}>
        {answered > 0 ? `Your ${answered} answer${answered === 1 ? '' : 's'} will be evaluated.` : 'You have not answered any questions, so there is nothing to evaluate.'}
      </Dialog>
    </div>
  )
}
