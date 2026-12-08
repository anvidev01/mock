import { api, type Interview } from '@/lib/api'

export const canRecogniseSpeech = typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

/** Voice sessions pass through the mic check; text sessions go straight to the room. */
export const roomPath = (i: Pick<Interview, 'id' | 'mode'>) => `/app/interviews/${i.mode === 'text' ? 'live' : 'check'}?id=${i.id}`

/** The preset offered to someone with no report yet: short, easy, technical. */
export async function startFirstInterview() {
  const r = await api.post<{ interview: Interview }>('/interviews', {
    type: 'Technical', difficulty: 'easy', durationMinutes: 10, mode: canRecogniseSpeech ? 'voice' : 'text', jdId: null, resumeId: null, focusAreas: [],
  })
  return roomPath(r.interview)
}
