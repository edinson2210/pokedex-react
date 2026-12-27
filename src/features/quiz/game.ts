// The rules of the game, without anything of the page. Every change gives a new game, or the same
// one when it is not allowed.
import type { DexEntry, ModelBook } from '../../data/types'
import { REGIONS } from '../../lib/regions'
import { familyOf } from './families'

export const ROUNDS = 10
export const OPTIONS = 4
/** In place of the number of a region */
export const ALL = 0
const VERSION = 1

export type Clue = 'cry' | 'type'

export interface Round {
  /** Species numbers */
  answer: number
  options: number[]
  chosen: number | null
  /** Clues that were asked for */
  cry: boolean
  type: boolean
}

export interface Game {
  v: number
  region: number
  rounds: Round[]
  /** The round being played. After the last one the game is over. */
  at: number
}

/** From 0 to 1, without reaching 1, such as Math.random */
export type Luck = () => number

export const isRegion = (region: unknown): region is number =>
  Number.isInteger(region) && (region as number) >= ALL && (region as number) <= REGIONS.length

/** Who can come out: only the ones with a 3D model, unless there are too few of them. */
export function makePool(entries: DexEntry[], models: ModelBook, region: number): DexEntry[] {
  const all = region === ALL ? entries : entries.filter(({ gen }) => gen === region)
  const solid = all.filter(({ id }) => models[id])
  return solid.length < ROUNDS * OPTIONS ? all : solid
}

function shuffle<T>(list: readonly T[], luck: Luck): T[] {
  const mixed = [...list]
  for (let i = mixed.length - 1; i > 0; i--) {
    const other = Math.floor(luck() * (i + 1))
    ;[mixed[i], mixed[other]] = [mixed[other], mixed[i]]
  }
  return mixed
}

/** One of each family, taking turns between the regions so that every game travels through them */
function pickAnswers(pool: DexEntry[], luck: Luck): DexEntry[] {
  const byRegion = new Map<number, DexEntry[]>()
  for (const entry of shuffle(pool, luck)) {
    const queue = byRegion.get(entry.gen)
    if (queue) queue.push(entry)
    else byRegion.set(entry.gen, [entry])
  }
  const queues = shuffle([...byRegion.values()], luck)
  const families = new Set<number>()
  const answers: DexEntry[] = []
  for (let turn = 0; answers.length < ROUNDS; turn++) {
    const queue = queues[turn % queues.length]
    const next = queue.findIndex(({ id }) => !families.has(familyOf(id)))
    if (next < 0) continue
    const [entry] = queue.splice(next, 1)
    families.add(familyOf(entry.id))
    answers.push(entry)
  }
  return shuffle(answers, luck)
}

/** How often a wrong name is looked for among the ones that look or feel like the right one */
const ALIKE = 0.7

/**
 * Three wrong names, each of its own family: often one of a similar type and one of a similar
 * size, and always one that the clue of the type rules out.
 */
function pickWrong(answer: DexEntry, pool: DexEntry[], luck: Luck): DexEntry[] {
  const kin = (other: DexEntry) => other.types.some((type) => answer.types.includes(type))
  const near = (other: DexEntry) => Math.abs(Math.log(other.height / answer.height)) < 0.35
  const families = new Set([familyOf(answer.id)])
  const wrong: DexEntry[] = []
  const pick = (wanted: (entry: DexEntry) => boolean) => {
    const free = pool.filter(({ id }) => !families.has(familyOf(id)))
    const fitting = free.filter(wanted)
    const from = fitting.length ? fitting : free
    const entry = from[Math.floor(luck() * from.length)]
    families.add(familyOf(entry.id))
    wrong.push(entry)
  }
  const often = (wanted: (entry: DexEntry) => boolean) => (luck() < ALIKE ? wanted : () => true)
  pick((other) => !kin(other))
  pick(often(kin))
  pick(often(near))
  return wrong
}

export function makeGame(pool: DexEntry[], region: number, luck: Luck): Game {
  const answers = pickAnswers(pool, luck)
  const taken = new Set(answers)
  const others = pool.filter((entry) => !taken.has(entry))
  // The same number of times in each place, or almost: ten is not a multiple of four
  const places = shuffle(
    answers.map((_, index) => index % OPTIONS),
    luck,
  )
  // Otherwise the first places would always be the ones that get the extra ones
  const turn = Math.floor(luck() * OPTIONS)
  const rounds = answers.map((answer, index): Round => {
    const options = shuffle(pickWrong(answer, others, luck), luck).map(({ id }) => id)
    options.splice((places[index] + turn) % OPTIONS, 0, answer.id)
    return { answer: answer.id, options, chosen: null, cry: false, type: false }
  })
  return { v: VERSION, region, rounds, at: 0 }
}

export const isOver = ({ rounds, at }: Game) => at >= rounds.length

function change(game: Game, next: Partial<Round>): Game {
  const rounds = game.rounds.map((round, index) =>
    index === game.at ? { ...round, ...next } : round,
  )
  return { ...game, rounds }
}

export function choose(game: Game, id: number): Game {
  const round = game.rounds[game.at]
  if (!round || round.chosen !== null || !round.options.includes(id)) return game
  return change(game, { chosen: id })
}

export function askClue(game: Game, clue: Clue): Game {
  const round = game.rounds[game.at]
  if (!round || round.chosen !== null || round[clue]) return game
  return change(game, { [clue]: true })
}

export function goOn(game: Game): Game {
  const round = game.rounds[game.at]
  return !round || round.chosen === null ? game : { ...game, at: game.at + 1 }
}

export interface Score {
  right: number
  /** Right without any clue */
  alone: number
  missed: number[]
}

export function scoreOf({ rounds }: Game): Score {
  const right = rounds.filter(({ answer, chosen }) => chosen === answer)
  return {
    right: right.length,
    alone: right.filter(({ cry, type }) => !cry && !type).length,
    missed: rounds
      .filter(({ answer, chosen }) => chosen !== null && chosen !== answer)
      .map(({ answer }) => answer),
  }
}

function isRound(round: unknown, known: ReadonlySet<number>, played: boolean): round is Round {
  if (typeof round !== 'object' || round === null) return false
  const { answer, options, chosen, cry, type } = round as Partial<Round>
  return (
    Array.isArray(options) &&
    options.length === OPTIONS &&
    new Set(options).size === OPTIONS &&
    options.every((id) => known.has(id)) &&
    options.includes(answer as number) &&
    (chosen === null ? !played : options.includes(chosen as number)) &&
    typeof cry === 'boolean' &&
    typeof type === 'boolean'
  )
}

/** A game that was saved, or null when it is broken, from another version, or not there. */
export function parseGame(text: string | null, known: ReadonlySet<number>): Game | null {
  try {
    const game = JSON.parse(text ?? '') as Partial<Game> | null
    if (!game || game.v !== VERSION || !isRegion(game.region)) return null
    const { rounds, at } = game
    if (!Array.isArray(rounds) || rounds.length !== ROUNDS) return null
    if (!Number.isInteger(at) || at! < 0 || at! > ROUNDS) return null
    return rounds.every((round, index) => isRound(round, known, index < at!))
      ? (game as Game)
      : null
  } catch {
    return null
  }
}
