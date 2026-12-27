import type { DexDetail, DexEntry, DexForm } from '../../data/types'

/** What the page is about: a species as it usually is, or one of its forms. */
export interface View {
  /** The one of its pictures */
  id: number
  /** Null for the usual one */
  form: DexForm | null
  types: DexEntry['types']
  stats: DexEntry['stats']
  height: number
  weight: number
  abilities: DexDetail['abilities']
}

export function viewOf(entry: DexEntry, detail: DexDetail | null, slug: string | null): View {
  const form = detail?.forms.find((one) => one.slug === slug) ?? null
  const { id, types, stats, height, weight, abilities } = form ?? { abilities: [], ...entry }
  return {
    id,
    form,
    types,
    stats,
    height,
    weight,
    abilities: form ? abilities : (detail?.abilities ?? []),
  }
}

/** For the first screen: the newest text that is short enough, or the shortest. */
export function introduction(texts: DexDetail['texts']): string {
  const short = texts.filter(({ text }) => text.length <= 150)
  if (short.length) return short[short.length - 1].text
  return [...texts].sort((a, b) => a.text.length - b.text.length)[0]?.text ?? ''
}
