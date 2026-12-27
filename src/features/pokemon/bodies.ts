// What the stage has to know about the body of a form, by the name that PokeAPI gives it.
import type { ModelEntry } from '../../data/types'

/** Megas and gigamax, which children look for first. */
export type FormKind = 'mega' | 'gmax' | null

const GIANT = /-(gmax|eternamax)$/
const MEGA = /-(mega|primal)(-[xyz])?$/

/** As big as a building, with the clouds of its energy turning over its head */
export const isGiant = (slug: string) => GIANT.test(slug)

export function kindOf(slug: string): FormKind {
  if (isGiant(slug)) return 'gmax'
  return MEGA.test(slug) ? 'mega' : null
}

/**
 * Forms that stay in the air: they have no feet, or their model is flying. Chosen by looking at
 * every model (L8 of odd/tasks/formas-3d.md), plus the forms with the same body that have none.
 */
export const FLOATING: ReadonlySet<string> = new Set([
  'basculin-blue-striped',
  'basculin-white-striped',
  'braviary-hisui',
  'butterfree-gmax',
  'darkrai-mega',
  'diancie-mega',
  'eelektross-mega',
  'floette-eternal',
  'floette-mega',
  'giratina-origin',
  'glalie-mega',
  'kyogre-primal',
  'latias-mega',
  'latios-mega',
  'malamar-mega',
  'metagross-mega',
  'necrozma-dawn',
  'qwilfish-hisui',
  'rayquaza-mega',
  'rotom-fan',
  'rotom-frost',
  'rotom-heat',
  'rotom-mow',
  'rotom-wash',
  'salamence-mega',
  'sharpedo-mega',
  'wishiwashi-school',
  'zygarde-mega',
])

export const floats = (slug: string) => FLOATING.has(slug)

/**
 * Share of their height under the water, for those whose face is so low that the usual one covers
 * it. By number of PokeAPI, of the species or of the form.
 */
export const DRAUGHTS: Readonly<Record<number, number>> = {
  // Finizen and Palafin: their eyes and their smile are in the lower third
  963: 0.04,
  964: 0.04,
}

export const draughtOf = (id: number): number | undefined => DRAUGHTS[id]

/** Radians for the models whose best side is not the front. A positive one goes against the clock, seen from above. */
export const TURNS: Readonly<Record<string, number>> = {
  // It lies on its tail, looking away from the front of its file
  'inteleon-gmax': 2.4,
}

/** The turn of the book, when it brings one, wins over this one. */
export function turned(model: ModelEntry | null, slug: string | null): ModelEntry | null {
  const turn = slug === null ? undefined : TURNS[slug]
  return model && turn !== undefined ? { turn, ...model } : model
}
