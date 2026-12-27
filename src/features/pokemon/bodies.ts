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
 * every model (L8 of odd/tasks/formas-3d.md, L9 of modelos.md), plus the forms with the same body that have none.
 */
export const FLOATING: ReadonlySet<string> = new Set([
  'aegislash-blade',
  'basculin-blue-striped',
  'basculin-white-striped',
  'braviary-hisui',
  'butterfree-gmax',
  'chandelure-mega',
  'chimecho-mega',
  'darkrai-mega',
  'diancie-mega',
  'dragalge-mega',
  'eelektross-mega',
  'eternatus-eternamax',
  'floette-eternal',
  'floette-mega',
  'giratina-origin',
  'glalie-mega',
  'glimmora-mega',
  'kyogre-primal',
  'latias-mega',
  'latios-mega',
  'malamar-mega',
  'meowstic-female-mega',
  'meowstic-male-mega',
  'metagross-mega',
  'minior-blue',
  'minior-green',
  'minior-indigo',
  'minior-orange',
  'minior-red',
  'minior-violet',
  'minior-yellow',
  'necrozma-dawn',
  'necrozma-ultra',
  'qwilfish-hisui',
  'rayquaza-mega',
  'rotom-fan',
  'rotom-frost',
  'rotom-heat',
  'rotom-mow',
  'rotom-wash',
  'salamence-mega',
  'sharpedo-mega',
  'thundurus-therian',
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

/**
 * Whoever is measured from end to end. The Pokedex gives one number, and it calls it height: that is
 * what a standing body measures, and also a bird with its wings open. But these swim, crawl or fly
 * stretched out, or are a row of several, and standing that high they would be monsters: Wailord
 * would be 35 m long. Chosen by looking at every model more than twice as wide as it is high, and at
 * the serpents. Those that rear up, such as Milotic, are not here: their model is as high as long.
 */
export const LONG: ReadonlySet<string> = new Set(
  `anorith arrokuda barboach barraskewda basculegion basculin basculin-blue-striped
  basculin-white-striped beldum centiskorch centiskorch-gmax clodsire dewgong dondozo dudunsparce
  dudunsparce-three-segment dunsparce eelektrik eelektross-mega eternatus falinks finizen furret
  goldeen gorebyss gumshoos gyarados gyarados-mega huntail kyogre kyogre-primal latias latias-mega
  latios latios-mega mantine mantyke naganadel onix palafin rayquaza rayquaza-mega relicanth
  salandit sandaconda sizzlipede skorupi slakoth slowpoke slowpoke-galar steelix steelix-mega
  stunfisk stunfisk-galar tatsugiri tirtouga tynamo veluza vikavolt wailord whiscash wimpod wingull
  wishiwashi wishiwashi-school yanma yanmega yungoos`.split(/\s+/),
)

export const isLong = (slug: string) => LONG.has(slug)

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
