import { useEffect, useState } from 'react'
import { liveQuery } from 'dexie'

/** Minimal Dexie live-query hook so we don't need dexie-react-hooks. */
export function useLive<T>(fn: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined)
  useEffect(() => {
    const sub = liveQuery(fn).subscribe({
      next: (v) => setValue(v),
      error: (e) => console.error('[useLive]', e),
    })
    return () => sub.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return value
}
