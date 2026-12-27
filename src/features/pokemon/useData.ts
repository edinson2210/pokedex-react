import { useCallback, useEffect, useState } from 'react'

/** What has arrived, so that a page shown before paints whole in its first render */
const arrived = new Map<string, unknown>()

interface Loaded<T> {
  data: T | null
  failed: boolean
  retry: () => void
}

/** `key` names the data; `load` has to be stable for it. */
export function useData<T>(key: string, load: () => Promise<T>): Loaded<T> {
  const [failure, setFailure] = useState<string | null>(null)
  const [, setCount] = useState(0)
  const known = arrived.get(key) as T | undefined

  useEffect(() => {
    if (arrived.has(key) || failure === key) return
    let gone = false
    load().then(
      (data) => {
        arrived.set(key, data)
        if (!gone) setCount((count) => count + 1)
      },
      () => {
        if (!gone) setFailure(key)
      },
    )
    return () => {
      gone = true
    }
    // `load` belongs to the key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, failure])

  const retry = useCallback(() => setFailure(null), [])
  return { data: known ?? null, failed: failure === key, retry }
}

/** Before it is asked for: a neighbour that may come next. */
export function preload<T>(key: string, load: () => Promise<T>) {
  if (arrived.has(key)) return
  load().then(
    (data) => arrived.set(key, data),
    () => {},
  )
}
