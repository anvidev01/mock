import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import type { Usage } from './api'
import { useApi } from './useApi'

/** GET /billing/usage is the only source for interview counts. Refetches on navigation so every screen agrees. */
export function useUsage() {
  const r = useApi<Usage>('/billing/usage')
  const { pathname } = useLocation()
  const { reload } = r
  useEffect(() => { void reload() }, [pathname, reload])
  return r
}

export function usageRuleText(u: Pick<Usage, 'rules'> | null | undefined) {
  const mins = u?.rules?.shortSessionMinutes ?? 5
  return `An interview holds a slot while it runs. Sessions that end under ${mins} minutes don't count, and reassessments are free.`
}

export function UsageRule({ usage, className = '' }: { usage: Usage | null | undefined; className?: string }) {
  return <p className={`text-[12px] text-ink-3 ${className}`}>{usageRuleText(usage)}</p>
}
