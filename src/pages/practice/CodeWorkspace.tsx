import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Play, Check, X } from 'lucide-react'
import { Badge, Button, Callout, Select, Tabs, Textarea } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import { MissingRecord } from '@/components/ui/MissingRecord'
import { BookmarkButton } from '@/pages/bookmarks/BookmarkButton'
import { FeedbackView, saveAndReview } from '@/pages/practice/QuestionBank'
import { useApi } from '@/lib/useApi'
import { ApiError, errorMessage, type PracticeAttempt, type PracticeQuestionDetail, type SampleCase } from '@/lib/api'
import { cn } from '@/lib/cn'

const langLabel: Record<string, string> = { javascript: 'JavaScript', java: 'Java', python: 'Python', cpp: 'C++', sql: 'PostgreSQL' }
type CaseResult = { name: string; expected: string; got: string; pass: boolean }

/**
 * Runs JavaScript sample cases in a Web Worker in this browser (2 s limit). Nothing is executed on the server.
 * Design problems use LeetCode form: ops[0] constructs className, later ops call methods.
 */
function runJsSamples(code: string, className: string, samples: SampleCase[]): Promise<CaseResult[] | { error: string }> {
  const harness = `${code}
;self.onmessage = (e) => {
  const out = []
  for (const c of e.data) {
    try {
      let obj = null; const got = []
      c.ops.forEach((op, i) => {
        if (i === 0) { obj = new ${className}(...c.args[0]); got.push(null) }
        else { const r = obj[op](...c.args[i]); got.push(r === undefined ? null : r) }
      })
      out.push({ name: c.name, got: JSON.stringify(got) })
    } catch (err) { out.push({ name: c.name, got: 'Error: ' + (err && err.message) }) }
  }
  self.postMessage(out)
}`
  return new Promise(resolve => {
    const url = URL.createObjectURL(new Blob([harness], { type: 'text/javascript' }))
    let w: Worker
    try { w = new Worker(url) } catch (e) { resolve({ error: String(e) }); return }
    const t = window.setTimeout(() => { w.terminate(); resolve({ error: 'Stopped after 2 seconds. Check for an infinite loop.' }) }, 2000)
    w.onerror = e => { window.clearTimeout(t); w.terminate(); resolve({ error: e.message || 'Your code did not compile.' }); e.preventDefault() }
    w.onmessage = e => {
      window.clearTimeout(t); w.terminate(); URL.revokeObjectURL(url)
      const got = e.data as { name: string; got: string }[]
      resolve(samples.map((c, i) => { const exp = JSON.stringify(c.expected); return { name: c.name, expected: exp, got: got[i]?.got ?? '', pass: got[i]?.got === exp } }))
    }
    w.postMessage(samples.map(c => ({ name: c.name, ops: c.ops, args: c.args })))
  })
}

export default function CodeWorkspace() {
  const { id = '' } = useParams()
  const { data, error, loading, reload } = useApi<{ question: PracticeQuestionDetail }>(`/questions/${encodeURIComponent(id)}`)
  if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
    return <MissingRecord back="/app/practice" backLabel="Question bank" title="Problem not found" body={`There is no practice problem with the id ${id}.`} />
  }
  return (
    <Async loading={loading} error={error} onRetry={reload}>
      {data && (data.question.problem
        ? <Workspace q={data.question} />
        : <MissingRecord back="/app/practice" backLabel="Question bank" title={data.question.title} body="This question has no coding workspace. Answer it from the question bank." />)}
    </Async>
  )
}

function Workspace({ q }: { q: PracticeQuestionDetail }) {
  const p = q.problem!
  const langs = Object.keys(p.starter)
  const [lang, setLang] = useState(langs[0])
  const [code, setCode] = useState<Record<string, string>>({ ...p.starter })
  const [left, setLeft] = useState<'problem' | 'hints' | 'history'>('problem')
  const [hintsShown, setHintsShown] = useState(0)
  const [running, setRunning] = useState<null | 'run' | 'submit'>(null)
  const [cases, setCases] = useState<CaseResult[] | { error: string } | null>(null)
  const [submitted, setSubmitted] = useState<{ attempt: PracticeAttempt; aiError: string | null } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [history, setHistory] = useState(q.attemptHistory)
  const canRun = p.kind === 'code' && lang === 'javascript' && !!p.samples?.length && !!p.className

  const run = async () => {
    setRunning('run'); setCases(null)
    setCases(await runJsSamples(code[lang], p.className!, p.samples!))
    setRunning(null)
  }
  const submit = async () => {
    setRunning('submit'); setErr(null); setSubmitted(null)
    try { const r = await saveAndReview(q.slug ?? q.id, code[lang], lang); setSubmitted(r); setHistory(h => [r.attempt, ...h]) } catch (e) { setErr(errorMessage(e)) } finally { setRunning(null) }
  }

  return (
    <div className="-mx-4 md:-mx-8 -mt-6 md:-mt-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 md:px-8 py-3 border-b border-line bg-surface">
        <Link to="/app/practice" className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink"><ArrowLeft size={14} /> Question bank</Link>
        <span className="hidden sm:block h-4 w-px bg-line" aria-hidden />
        <h1 className="text-[15px] font-semibold">{q.title}</h1>
        <Badge tone="neutral" className="capitalize">{q.difficulty}</Badge>
        <BookmarkButton kind="question" targetId={q.id} bookmarkId={q.bookmarkId} className="ml-auto" />
      </div>

      <div className="grid lg:grid-cols-2 min-h-[calc(100vh-7.5rem)]">
        <section className="min-w-0 border-r border-line px-4 md:px-8 py-5 overflow-auto">
          <Tabs value={left} onChange={setLeft} className="mb-4" tabs={[
            { value: 'problem', label: 'Problem' },
            { value: 'hints', label: 'Hints', count: p.hints.length },
            { value: 'history', label: 'Your attempts', count: history.length },
          ]} />
          {left === 'problem' && (
            <div className="space-y-3 text-[14px] leading-relaxed text-ink-2">
              {p.statement.map((s, i) => <p key={i}>{s}</p>)}
              {p.query && <><div className="eyebrow mt-4">Query</div><pre className="font-mono text-[12.5px] bg-paper-2 border border-line rounded-sm p-3 whitespace-pre-wrap">{p.query}</pre></>}
              {p.before && <><div className="eyebrow mt-4">Plan today</div><pre className="font-mono text-[12px] bg-paper-2 border border-line rounded-sm p-3 whitespace-pre-wrap">{p.before}</pre></>}
              {p.examples.map((ex, i) => (
                <div key={i} className="mt-4">
                  <div className="eyebrow mb-1">Example {i + 1}</div>
                  <pre className="font-mono text-[12px] bg-paper-2 border border-line rounded-sm p-3 whitespace-pre-wrap">{`Input:\n${ex.input}\n\nOutput: ${ex.output}`}</pre>
                  {ex.explain && <p className="mt-1 text-[13px] text-ink-3">{ex.explain}</p>}
                </div>
              ))}
              {p.constraints.length > 0 && <><div className="eyebrow mt-4">Constraints</div><ul className="list-disc pl-5 text-[13px]">{p.constraints.map(c => <li key={c}>{c}</li>)}</ul></>}
            </div>
          )}
          {left === 'hints' && (
            <div className="space-y-3 text-[13.5px] text-ink-2">
              {p.hints.slice(0, hintsShown).map((h, i) => <p key={i} className="border-l-2 border-line-2 pl-3"><span className="font-mono text-ink-3 mr-1">{i + 1}.</span>{h}</p>)}
              {hintsShown < p.hints.length
                ? <Button size="sm" variant="secondary" onClick={() => setHintsShown(n => n + 1)}>Show hint {hintsShown + 1} of {p.hints.length}</Button>
                : <p className="text-ink-3">That is every hint.</p>}
            </div>
          )}
          {left === 'history' && (history.length === 0 ? <p className="text-[13.5px] text-ink-3">No attempts yet. Submit to save one.</p> : (
            <ul className="divide-y divide-line text-[13px]">
              {history.map(a => (
                <li key={a.id} className="py-2.5">
                  <div className="flex items-center gap-2 text-ink-3"><span>{new Date(a.createdAt).toLocaleString()}</span><span>· {langLabel[a.language ?? ''] ?? a.language}</span>{a.score !== null ? <Badge tone={a.score >= 50 ? 'neutral' : 'bad'}>Score {a.score}</Badge> : <span>· not reviewed</span>}</div>
                  {a.feedback && <p className="mt-1 text-ink-2">{a.feedback.summary}</p>}
                </li>
              ))}
            </ul>
          ))}
        </section>

        <section className="min-w-0 flex flex-col">
          <div className="flex items-center gap-2 px-4 py-2 border-b border-line bg-paper">
            <Select aria-label="Language" value={lang} onChange={e => { setLang(e.target.value); setCases(null) }} className="h-7 w-auto text-[12.5px]">
              {langs.map(l => <option key={l} value={l}>{langLabel[l] ?? l}</option>)}
            </Select>
            <div className="ml-auto flex gap-2">
              {p.kind === 'code' && <Button size="sm" variant="secondary" disabled={!canRun || !!running} onClick={run} title={canRun ? 'Runs the sample cases in your browser' : 'Run is available for JavaScript only'}><Play size={13} /> {running === 'run' ? 'Running…' : 'Run samples'}</Button>}
              <Button size="sm" variant="primary" disabled={!!running || code[lang].trim() === p.starter[lang].trim()} onClick={submit}>{running === 'submit' ? 'Saving and reviewing…' : 'Submit'}</Button>
            </div>
          </div>
          <div className="relative flex-1 min-h-[360px]">
            {p.kind === 'sql'
              ? <Textarea value={code[lang]} onChange={e => setCode(c => ({ ...c, [lang]: e.target.value }))} aria-label="Code editor" spellCheck={false} className="absolute inset-0 rounded-none border-0 font-mono text-[13px]" />
              : <CodeEditor value={code[lang]} onChange={v => setCode(c => ({ ...c, [lang]: v }))} indent={lang === 'javascript' ? 2 : 4} />}
          </div>
          <div className="border-t border-line px-4 py-3 text-[13px] max-h-[45vh] overflow-auto" aria-live="polite">
            <p className="text-[12px] text-ink-3">
              {p.kind === 'code'
                ? 'Run executes the sample cases in your browser for JavaScript only; other languages are not executed. Submit saves your code and asks the AI to review it by reading it. There are no hidden tests.'
                : 'Your SQL is not executed. Submit saves it and asks the AI to review the index against the query.'}
            </p>
            {cases && ('error' in cases ? <Callout tone="bad" className="mt-2">{cases.error}</Callout> : (
              <ul className="mt-2 space-y-1.5" data-testid="sample-results">
                {cases.map(c => (
                  <li key={c.name} className="flex items-start gap-2">
                    {c.pass ? <Check size={14} className="mt-0.5 text-good" /> : <X size={14} className="mt-0.5 text-bad" />}
                    <div className="min-w-0"><div className="font-medium">{c.name}</div>{!c.pass && <div className="font-mono text-[12px] text-ink-3 break-all">expected {c.expected}<br />got {c.got}</div>}</div>
                  </li>
                ))}
                <li className="text-[12px] text-ink-3">{cases.filter(c => c.pass).length} of {cases.length} sample cases passed.</li>
              </ul>
            ))}
            {err && <p role="alert" className="mt-2 text-bad">{err}</p>}
            {submitted && (
              <div className="mt-3" role="status">
                <div className="font-medium">Attempt saved</div>
                {submitted.aiError ? <p className="mt-1 text-ink-3">{submitted.aiError}</p> : <FeedbackView a={submitted.attempt} />}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function CodeEditor({ value, onChange, indent, disabled }: { value: string; onChange: (v: string) => void; indent: number; disabled?: boolean }) {
  const ta = useRef<HTMLTextAreaElement>(null)
  const gutter = useRef<HTMLDivElement>(null)
  const lines = value.split('\n').length
  const [cursor, setCursor] = useState({ line: 1, col: 1 })
  const pendingSel = useRef<number | null>(null)
  useLayoutEffect(() => {
    const el = ta.current
    if (el && pendingSel.current !== null) {
      el.selectionStart = el.selectionEnd = pendingSel.current
      pendingSel.current = null
      updateCursor()
    }
  }, [value])

  const updateCursor = () => {
    const el = ta.current
    if (!el) return
    const before = el.value.slice(0, el.selectionStart).split('\n')
    setCursor({ line: before.length, col: before[before.length - 1].length + 1 })
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      const { selectionStart: s, selectionEnd: end } = el
      const pad = ' '.repeat(indent)
      const next = value.slice(0, s) + pad + value.slice(end)
      pendingSel.current = s + indent
      onChange(next)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const s = el.selectionStart
      const lineStart = value.lastIndexOf('\n', s - 1) + 1
      const current = value.slice(lineStart, s)
      let lead = current.match(/^\s*/)?.[0] ?? ''
      if (/[{:(]\s*$/.test(current)) lead += ' '.repeat(indent)
      const next = value.slice(0, s) + '\n' + lead + value.slice(el.selectionEnd)
      pendingSel.current = s + 1 + lead.length
      onChange(next)
    }
  }

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="flex flex-1 min-h-0 bg-surface">
        <div ref={gutter} className="select-none overflow-hidden py-3 pl-3 pr-3 text-right font-mono text-[12.5px] leading-[20px] text-ink-3 bg-paper/60 border-r border-line tabular" aria-hidden>
          {Array.from({ length: lines }, (_, i) => <div key={i} className={cn(i + 1 === cursor.line && 'text-ink-2')}>{i + 1}</div>)}
        </div>
        <textarea
          ref={ta} value={value} disabled={disabled} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="Code editor"
          onChange={e => { onChange(e.target.value); updateCursor() }}
          onKeyDown={onKeyDown} onKeyUp={updateCursor} onClick={updateCursor}
          onScroll={e => { if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop }}
          className="flex-1 resize-none bg-transparent font-mono text-[12.5px] leading-[20px] text-ink py-3 px-3 outline-none focus-visible:outline-none whitespace-pre overflow-auto scroll-thin [tab-size:4] disabled:text-ink-3"
        />
      </div>
      <div className="flex items-center justify-between h-7 px-3 border-t border-line bg-paper text-[11.5px] font-mono text-ink-3">
        <span>Ln {cursor.line}, Col {cursor.col}</span>
        <span>Spaces: {indent} · Tab indents</span>
      </div>
    </div>
  )
}
