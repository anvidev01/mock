import type { GapStatus, Severity } from '@/data/learn'

export const severityMeta: Record<Severity, { label: string; dot: string; text: string }> = {
  high: { label: 'High', dot: 'bg-bad', text: 'text-bad' },
  medium: { label: 'Medium', dot: 'bg-warn', text: 'text-warn' },
  low: { label: 'Low', dot: 'bg-ink-4', text: 'text-ink-3' },
}
export const statusMeta: Record<GapStatus, { label: string; tone: 'info' | 'neutral' | 'outline' | 'good' }> = {
  ready: { label: 'Ready to reassess', tone: 'info' },
  learning: { label: 'Learning', tone: 'neutral' },
  'not-started': { label: 'Not started', tone: 'outline' },
  verified: { label: 'Verified', tone: 'good' },
}

