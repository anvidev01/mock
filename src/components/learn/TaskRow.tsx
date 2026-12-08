import { Link } from 'react-router-dom'
import { BookOpen, PlayCircle, ListChecks, Code2, RotateCcw } from 'lucide-react'
import type { Task, TaskType } from '@/data/learn'
import { cn } from '@/lib/cn'
import { taskStore } from './taskStore'

export const taskTypeMeta: Record<TaskType, { label: string; icon: typeof BookOpen }> = {
  read: { label: 'Read', icon: BookOpen },
  watch: { label: 'Watch', icon: PlayCircle },
  practise: { label: 'Practise', icon: ListChecks },
  code: { label: 'Code', icon: Code2 },
  reassess: { label: 'Reassess', icon: RotateCcw },
}

export function TaskTypeLabel({ type, className }: { type: TaskType; className?: string }) {
  const m = taskTypeMeta[type]
  const Icon = m.icon
  return (
    <span className={cn('inline-flex items-center gap-1 text-[12px]', type === 'reassess' ? 'text-ink' : 'text-ink-3', className)}>
      <Icon size={13} strokeWidth={1.75} aria-hidden /> {m.label}
    </span>
  )
}

/** One checkable task. `compact` drops the source line and progress bar. */
export function TaskRow({ task, compact = false, showGap = true }: { task: Task; compact?: boolean; showGap?: boolean }) {
  const progress = task.done ? 100 : task.progress ?? 0
  const id = `task-${task.id}`
  return (
    <li className="flex items-start gap-3 py-2.5">
      <input id={id} type="checkbox" checked={task.done} onChange={() => taskStore.toggle(task.id)}
        className="mt-[3px] size-4 accent-ink shrink-0 cursor-pointer" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <label htmlFor={id} className={cn('text-[14px] cursor-pointer', task.done ? 'text-ink-3 line-through decoration-ink-4' : 'text-ink')}>
            {task.title}
          </label>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-3">
          <TaskTypeLabel type={task.type} />
          {showGap && <Link to={`/app/learn/${task.topic}`} className="hover:text-ink underline-offset-2 hover:underline">{task.gapLabel}</Link>}
          {!compact && task.source && <span className="truncate max-w-full">{task.source}</span>}
        </div>
        {!compact && !task.done && progress > 0 && (
          <div className="mt-2 flex items-center gap-2 max-w-60">
            <div className="h-1 flex-1 bg-paper-2 rounded-full"><div className="h-full bg-ink rounded-full" style={{ width: `${progress}%` }} /></div>
            <span className="font-mono text-[11px] text-ink-3 tabular">{progress}%</span>
          </div>
        )}
      </div>
      <div className="text-right shrink-0">
        <div className={cn('font-mono text-[12px] tabular', task.done ? 'text-ink-3' : 'text-ink-2')}>{task.due}</div>
        <div className="font-mono text-[11px] text-ink-3 tabular">{task.minutes} min</div>
      </div>
    </li>
  )
}
