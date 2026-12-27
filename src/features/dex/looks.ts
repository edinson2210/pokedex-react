import type { Registered } from '../register/register'
import type { DexQuery } from './query'
import { numberIn } from './select'

/** shown: not registered, but the visitor asked for all of them in colour */
export type Look = 'unknown' | 'registered' | 'shown'

export const lookOf = (id: number, { seen, all }: Pick<Registered, 'seen' | 'all'>): Look =>
  seen.has(id) ? 'registered' : all ? 'shown' : 'unknown'

export const countSeen = (entries: { id: number }[], seen: ReadonlySet<number>) =>
  entries.reduce((count, { id }) => count + Number(seen.has(id)), 0)

/** Whoever typed a name knows it already, and an alphabetical list without names makes no sense. */
export const showsNames = ({ text, sort }: DexQuery) =>
  sort === 'name' || (text.trim() !== '' && numberIn(text) === null)
