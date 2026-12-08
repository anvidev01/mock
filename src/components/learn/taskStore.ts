import { useSyncExternalStore } from 'react'
import { tasks as seed, type Task } from '@/data/learn'

/**
 * Tiny in-memory store so ticking a task on Home also ticks it on the
 * learning plan and topic pages during the session. Replace with API calls.
 */
let state: Task[] = seed.map(t => ({ ...t }))
const listeners = new Set<() => void>()

function emit() { listeners.forEach(l => l()) }

export const taskStore = {
  toggle(id: string) {
    state = state.map(t => (t.id === id ? { ...t, done: !t.done } : t))
    emit()
  },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l) } },
  get() { return state },
}

export function useTasks() {
  return useSyncExternalStore(taskStore.subscribe, taskStore.get, taskStore.get)
}
