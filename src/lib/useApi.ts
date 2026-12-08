import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

/** GET a path and keep the result in state. Pass null to skip. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [loading, setLoading] = useState(!!path)
  const reload = useCallback(async () => {
    if (!path) return
    setLoading(true)
    try { setData(await api.get<T>(path)); setError(null) } catch (e) { setError(e) } finally { setLoading(false) }
  }, [path])
  useEffect(() => { void reload() }, [reload])
  return { data, error, loading, reload, setData }
}
