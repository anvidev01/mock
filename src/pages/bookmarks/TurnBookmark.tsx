import { useEffect, useState } from 'react'
import { api, type BookmarkItem } from '@/lib/api'
import { BookmarkButton } from './BookmarkButton'

let cache: { at: number; p: Promise<BookmarkItem[]> } | null = null
/** One /bookmarks?kind=turn request shared by every turn on a report page. */
function turnBookmarks() {
  if (!cache || Date.now() - cache.at > 3000) cache = { at: Date.now(), p: api.get<{ bookmarks: BookmarkItem[] }>('/bookmarks?kind=turn').then(r => r.bookmarks, () => []) }
  return cache.p
}

/** Bookmark toggle for one interview answer (report moment). */
export function TurnBookmark({ turnId }: { turnId: string }) {
  const [state, setState] = useState<{ ready: boolean; id: string | null }>({ ready: false, id: null })
  useEffect(() => { let live = true; turnBookmarks().then(bs => { if (live) setState({ ready: true, id: bs.find(b => b.targetId === turnId)?.id ?? null }) }); return () => { live = false } }, [turnId])
  if (!state.ready) return null
  return <BookmarkButton kind="turn" targetId={turnId} bookmarkId={state.id} label="Save moment" className="float-right -mt-1 -mr-1" onChange={() => { cache = null }} />
}
