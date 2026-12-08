import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Drag-and-drop file target with a fallback file picker. Used by Resume Studio and the JD upload. */
export function FileDrop({ accept, hint, onFile, compact, className }: {
  accept: string
  hint: string
  onFile: (f: File) => void
  compact?: boolean
  className?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const exts = accept.split(',').map(s => s.trim().toLowerCase())

  const take = (file: File | undefined) => {
    if (!file) return
    const ok = exts.some(e => file.name.toLowerCase().endsWith(e))
    if (!ok) { setError(`${file.name} is not a supported file. Use ${exts.join(', ')}.`); return }
    if (file.size > 2 * 1024 * 1024) { setError(`${file.name} is over 2 MB. Export it again with images removed.`); return }
    setError(null)
    onFile(file)
  }

  return (
    <div className={className}>
      <div
        onDragOver={e => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]) }}
        className={cn('border border-dashed rounded-sm text-center transition-colors',
          compact ? 'px-3 py-4' : 'px-6 py-8',
          over ? 'border-ink bg-paper-2' : 'border-line-2 bg-paper/50')}
      >
        <Upload size={compact ? 15 : 18} strokeWidth={1.75} className="mx-auto text-ink-3" />
        <div className={cn('mt-2 text-ink-2', compact ? 'text-[12.5px]' : 'text-[13.5px]')}>
          Drop a file here or{' '}
          <button type="button" onClick={() => input.current?.click()} className="underline underline-offset-4 decoration-line-2 hover:decoration-ink text-ink font-medium">
            choose one
          </button>
        </div>
        <div className="mt-1 text-[12px] text-ink-3">{hint}</div>
        <input ref={input} type="file" accept={accept} className="sr-only" aria-label="Choose file"
          onChange={e => { take(e.target.files?.[0]); e.target.value = '' }} />
      </div>
      {error && <p role="alert" className="mt-2 text-[12.5px] text-bad">{error}</p>}
    </div>
  )
}
