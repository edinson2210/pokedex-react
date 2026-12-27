import { useCallback, useEffect, useState } from 'react'
import { loadIndex } from '../../data/load'
import type { DexEntry } from '../../data/types'

// Kept once loaded, so that coming back to the list paints it in the first render
let known: DexEntry[] | null = null

export function useDex() {
  const [entries, setEntries] = useState(known)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (known) return
    let gone = false
    loadIndex().then(
      (loaded) => {
        known = loaded
        if (!gone) setEntries(loaded)
      },
      () => {
        if (!gone) setFailed(true)
      },
    )
    return () => {
      gone = true
    }
  }, [attempt])

  const retry = useCallback(() => {
    setFailed(false)
    setAttempt((count) => count + 1)
  }, [])

  return { entries, failed, retry }
}
