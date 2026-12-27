import type { DexEntry, DexForm, ModelBook } from '../../data/types'
import { kindOf } from './bodies'

/** Places in the first screen, the usual one and the way to the rest included */
const PLACES = 6

/** What children look for goes first: megas and gigamax, then whoever is in 3D. */
export function starsFirst(forms: DexForm[], book: ModelBook): DexForm[] {
  const rank = ({ id, slug }: DexForm) => (kindOf(slug) ? 0 : 2) + (book[id] ? 0 : 1)
  return [...forms].sort((a, b) => rank(a) - rank(b))
}

/** The forms for the first screen, with the chosen one always among them, and how many are left. */
export function shortList(
  forms: DexForm[],
  book: ModelBook,
  selected: DexForm | null,
): { shown: DexForm[]; more: number } {
  const all = starsFirst(forms, book)
  if (all.length < PLACES) return { shown: all, more: 0 }
  const shown = all.slice(0, PLACES - 2)
  if (selected && !shown.includes(selected)) shown[shown.length - 1] = selected
  return { shown, more: all.length - shown.length }
}

/** Says only what is known of their models. Without the book, nothing. */
export function formsLead(forms: Pick<DexForm, 'id'>[], entry: DexEntry, book: ModelBook | null) {
  const choose = 'Elegí una y toda la ficha pasa a ser la suya.'
  if (!book) return choose
  const solid = [entry, ...forms].filter(({ id }) => book[id]).length
  if (solid === forms.length + 1) return `${choose} Todas están en 3D: las podés girar.`
  if (solid === 0) return `${choose} No tienen modelo 3D: se proyecta su imagen.`
  return `${choose} Las que dicen 3D se pueden girar. De las demás se proyecta su imagen.`
}
