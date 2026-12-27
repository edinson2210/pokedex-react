// Contract for the generated files under public/data. Written by scripts/, read by the app.
import type { PokemonTypeName } from '../lib/pokemonTypes'

export type Rarity = 'legendary' | 'mythical' | 'baby' | null

/** public/data/index.json: one entry per species (1 to 1025), in National Dex order. */
export interface DexEntry {
  id: number
  slug: string
  /** Spanish name */
  name: string
  /** Primary type first */
  types: PokemonTypeName[]
  gen: number
  rarity: Rarity
  /** Metres and kilograms */
  height: number
  weight: number
  /** HP, attack, defence, special attack, special defence, speed */
  stats: [number, number, number, number, number, number]
}

/** public/data/p/<id>.json */
export interface DexDetail {
  id: number
  genus: string
  /** Spanish flavour texts, oldest first, without duplicates */
  texts: { version: string; text: string }[]
  habitat: string | null
  captureRate: number
  /** Percentage of females, or null when genderless */
  female: number | null
  eggGroups: string[]
  /** Steps to hatch */
  hatch: number
  growth: string
  happiness: number
  baseExperience: number
  /** Effort values given, same order as stats */
  effort: DexEntry['stats']
  abilities: { id: number; hidden: boolean }[]
  /** Moves from the newest game that has data. level is set for 'level' only. */
  moves: { id: number; how: 'level' | 'machine' | 'egg' | 'tutor'; level?: number }[]
  movesFrom: string
  items: { name: string; rarity: number }[]
  forms: DexForm[]
  /** Root of the evolution tree this species belongs to */
  evolution: EvolutionNode
  /** Places by game, newest first. Empty when PokeAPI has none. */
  places: { game: string; areas: string[] }[]
}

export interface DexForm {
  /** PokeAPI pokemon id, used for its image */
  id: number
  slug: string
  name: string
  types: PokemonTypeName[]
  stats: DexEntry['stats']
  height: number
  weight: number
  abilities: { id: number; hidden: boolean }[]
}

export interface EvolutionNode {
  id: number
  /** Ready to show in Spanish, one per alternative way, such as "Nivel 16" */
  how: string[]
  to: EvolutionNode[]
}

/** public/data/moves.json, keyed by id */
export type MoveBook = Record<
  number,
  {
    name: string
    type: PokemonTypeName
    kind: 'physical' | 'special' | 'status'
    power: number | null
    accuracy: number | null
    pp: number | null
    text: string
  }
>

/** public/data/abilities.json, keyed by id */
export type AbilityBook = Record<number, { name: string; text: string }>

/** public/data/models.json, keyed by species id. A missing key means there is no usable model. */
export type ModelBook = Record<number, ModelEntry>

export interface ModelEntry {
  /** Absolute URL or a path of this site */
  url: string
  bytes: number
  /** Name of the clip to loop, when it has a usable one */
  clip?: string
  /** Extra turn in radians so that it faces the camera, when the file does not */
  turn?: number
  shiny?: { url: string; bytes: number }
}
