import { cn } from '@/lib/cn'
import type { Difficulty, InterviewType, Mode, Pace } from '@/data/interviews'

/* ------------------------------------------------------------------
   Setup handed from /app/interviews/new → /check → /live. Kept in
   sessionStorage for the mock; the back end will own this later.
------------------------------------------------------------------- */
export interface SetupState {
  type: InterviewType | 'defense'
  role: string
  jd: string | null
  resume: string
  difficulty: Difficulty
  minutes: number
  mode: Mode
  pace: Pace
  weak: string[]
  claims?: string[]
  record?: 'full' | 'transcript'
}

const KEY = 'mocklingo.interviewSetup'
export const defaultSetup: SetupState = {
  type: 'technical', role: 'Backend Engineer (SDE-1)', jd: 'jd-fintech', resume: 'v4', difficulty: 'product',
  minutes: 30, mode: 'voice', pace: 'standard', weak: ['DBMS', 'Operating Systems', 'System Design'],
}
function loadSetup(): SetupState {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? { ...defaultSetup, ...JSON.parse(raw) } : defaultSetup
  } catch { return defaultSetup }
}
export function saveSetup(patch: Partial<SetupState>) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...loadSetup(), ...patch })) } catch { /* private mode */ }
}

export type VoiceState = 'speaking' | 'listening' | 'thinking' | 'idle'
const voiceCss = `
@keyframes vo-wave { 0%,100% { transform: scaleY(.25) } 50% { transform: scaleY(1) } }
@keyframes vo-think { 0%,100% { opacity: .2 } 50% { opacity: 1 } }`
const voiceLabel: Record<VoiceState, string> = { speaking: 'Interviewer speaking', listening: 'Listening to you', thinking: 'Thinking', idle: 'Your turn' }

/** State indicator for the live room. It shows what is happening, not an audio level. */
export function VoiceVisual({ state }: { state: VoiceState }) {
  const n = 21
  return (
    <div className="flex items-center gap-4" role="status">
      <style>{voiceCss}</style>
      <div className="flex items-center gap-[3px] h-9" aria-hidden>
        {Array.from({ length: n }, (_, i) => {
          const env = 0.25 + 0.75 * Math.sin(((i + 0.5) / n) * Math.PI)
          const animation = state === 'speaking' ? `vo-wave ${0.7 + (i % 5) * 0.12}s ease-in-out ${-(i % 7) * 0.13}s infinite`
            : state === 'listening' ? `vo-wave 1.8s ease-in-out ${-Math.abs(i - 10) * 0.12}s infinite`
            : state === 'thinking' ? `vo-think 1.2s ease-in-out ${i * 0.06}s infinite` : undefined
          return <span key={i} className={cn('w-[3px] rounded-full', state === 'listening' ? 'bg-signal' : state === 'idle' ? 'bg-white/25' : 'bg-mark')}
            style={{ height: state === 'idle' ? Math.max(4, 12 * env) : state === 'thinking' ? 6 : 36 * env, animation }} />
        })}
      </div>
      <span className="text-[13px] text-white/70">{voiceLabel[state]}</span>
    </div>
  )
}

/** Segmented level meter (mic). */
export function LevelMeter({ level, segments = 24, className, dark }: { level: number; segments?: number; className?: string; dark?: boolean }) {
  const lit = Math.round(level * segments)
  return (
    <div className={cn('flex gap-[3px] h-3', className)} role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)}>
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className={cn('flex-1 rounded-[1px] transition-colors duration-75',
          i < lit ? (i >= segments * 0.85 ? 'bg-warn' : 'bg-good') : dark ? 'bg-room-line' : 'bg-paper-2')} />
      ))}
    </div>
  )
}

export function fmtClock(s: number) {
  const m = Math.floor(Math.max(0, s) / 60), r = Math.floor(Math.max(0, s) % 60)
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}
