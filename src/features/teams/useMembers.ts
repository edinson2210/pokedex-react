import { useEffect, useMemo, useState } from 'react'
import { loadDetail } from '../../data/load'
import type { DexDetail, DexEntry } from '../../data/types'
import { contenderOf } from '../compare/contender'
import type { Contender } from '../compare/contender'
import { findSpecies } from '../pokemon/slug'
import type { Members } from './teams'

/** unknown: its name was saved by another version, or by hand. Null: nobody. */
export type Known = Contender | 'unknown' | null

/** Null for those whose data did not come: then they are the usual ones of their species */
const details = new Map<number, DexDetail | null>()

/**
 * Who they are. Null until the data of their forms has come. While that of a new one comes, the
 * last ones stay.
 */
export function useMembers(entries: DexEntry[], members: Members): Known[] | null {
  const names = members.map((one) => one ?? '').join(' ')
  const [, setCount] = useState(0)
  const asked = useMemo(
    () => names.split(' ').map((name) => (name ? (findSpecies(entries, name) ?? 'unknown') : null)),
    [entries, names],
  )
  const missing = asked
    .flatMap((one) =>
      one && one !== 'unknown' && one.form && !details.has(one.entry.id) ? [one.entry.id] : [],
    )
    .join(' ')

  useEffect(() => {
    if (!missing) return
    let gone = false
    const load = (id: number) =>
      loadDetail(id)
        .catch(() => null)
        .then((detail) => void details.set(id, detail))
    void Promise.all(missing.split(' ').map(Number).map(load)).then(
      () => !gone && setCount((count) => count + 1),
    )
    return () => {
      gone = true
    }
  }, [missing])

  const known = useMemo(
    () =>
      missing
        ? null
        : asked.map((one) =>
            one && one !== 'unknown'
              ? contenderOf(one, one.form ? (details.get(one.entry.id) ?? null) : null)
              : one,
          ),
    [asked, missing],
  )
  const [last, setLast] = useState(known)
  if (known && known !== last) setLast(known)
  return known ?? last
}

export const isSomebody = (one: Known): one is Contender => one !== null && one !== 'unknown'
