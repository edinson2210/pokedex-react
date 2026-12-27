import type { DexEntry } from '../../data/types'
import { fold } from '../../lib/text'
import { EMPTY_QUERY } from '../dex/query'
import { selectDex } from '../dex/select'

/** The form is chosen after its species: here its name only gets in the way */
const FORMS = /\b(mega|gigamax|gmax|gigantamax|dinamax|(de )?(alola|galar|hisui|paldea))\b/gi

/** Like the search of the list, with the names that start with what was written first. */
export function searchDex(entries: DexEntry[], text: string): DexEntry[] {
  const find = (words: string) => selectDex(entries, { ...EMPTY_QUERY, text: words })
  const species = text.replace(FORMS, ' ').replace(/^[\s-]+/, '')
  const wanted = fold(species) ? species : text
  const start = fold(wanted)
  const rank = ({ name }: DexEntry) => {
    const own = fold(name)
    return own === start ? 0 : own.startsWith(start) ? 1 : 2
  }
  const found = find(wanted)
  return start ? found.sort((a, b) => rank(a) - rank(b) || a.id - b.id) : found
}
