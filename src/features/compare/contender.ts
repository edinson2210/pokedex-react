import type { DexDetail, DexEntry, DexForm } from '../../data/types'
import { isLong } from '../pokemon/bodies'
import { fullName } from './address'
import type { Asked } from './address'
import type { Measured } from './words'

/** One of the two, as it was chosen: a species as it usually is, or one of its forms. */
export interface Contender extends Measured {
  /** Of its pictures and its model */
  id: number
  /** Name in the address */
  slug: string
  entry: DexEntry
  form: DexForm | null
  types: DexEntry['types']
  stats: DexEntry['stats']
}

/** A form that does not exist is the usual one. */
export function contenderOf({ entry, form: asked }: Asked, detail: DexDetail | null): Contender {
  const form = (asked && detail?.forms.find(({ slug }) => slug === asked)) || null
  const { id, slug, types, stats, height, weight } = form ?? entry
  const name = fullName(entry, form)
  return { id, slug, name, entry, form, types, stats, height, weight, long: isLong(slug) }
}
