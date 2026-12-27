import { describe, expect, it } from 'vitest'
import type { DexEntry, ModelBook } from '../../data/types'
import { familyOf } from './families'
import {
  ALL,
  OPTIONS,
  ROUNDS,
  choose,
  goOn,
  isOver,
  makeGame,
  makePool,
  parseGame,
  scoreOf,
  askClue,
} from './game'
import type { Game } from './game'
import index from '../../../public/data/index.json'
import species from '../../../public/data/models.json'
import forms from '../../../public/data/form-models.json'
import painted from '../../../public/data/painted-models.json'
import forged from '../../../public/data/forged-models.json'

const entries = index as unknown as DexEntry[]
// As the app gets it: with forms among its keys
const models = { ...species, ...forms, ...painted, ...forged } as unknown as ModelBook
const byId = new Map(entries.map((entry) => [entry.id, entry]))

/** mulberry32: the same numbers for the same seed */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const REGIONS = [ALL, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const games = (region: number, count: number) => {
  const pool = makePool(entries, models, region)
  return Array.from({ length: count }, (_, seed) => makeGame(pool, region, seeded(seed)))
}

describe('the pool', () => {
  it('has every species with a model when no region is chosen', () => {
    const pool = makePool(entries, models, ALL)
    expect(pool.map(({ id }) => id)).toEqual(entries.map(({ id }) => id).filter((id) => models[id]))
    expect(new Set(pool.map(({ gen }) => gen)).size).toBe(9)
  })

  it('has only the chosen region', () => {
    const pool = makePool(entries, models, 1)
    expect(pool).toHaveLength(151)
    expect(pool.every(({ gen }) => gen === 1)).toBe(true)
    expect(makePool(entries, models, 9).every(({ id }) => models[id])).toBe(true)
  })

  it('takes the ones without a model when there would be too few', () => {
    const few = Object.fromEntries(Object.entries(models).filter(([id]) => Number(id) < 20))
    expect(makePool(entries, few, 1)).toHaveLength(151)
    expect(makePool(entries, {}, ALL)).toHaveLength(entries.length)
  })
})

describe('a new game', () => {
  it.each(REGIONS)('is fair in region %i, whatever the luck', (region) => {
    const allowed = new Set(makePool(entries, models, region).map(({ id }) => id))
    for (const game of games(region, 60)) {
      expect(game).toMatchObject({ region, at: 0 })
      expect(game.rounds).toHaveLength(ROUNDS)
      expect(new Set(game.rounds.map(({ answer }) => familyOf(answer))).size).toBe(ROUNDS)
      for (const { answer, options, chosen, cry, type } of game.rounds) {
        expect({ chosen, cry, type }).toEqual({ chosen: null, cry: false, type: false })
        expect(options).toHaveLength(OPTIONS)
        expect(options).toContain(answer)
        expect(options.every((id) => allowed.has(id))).toBe(true)
        expect(new Set(options.map((id) => byId.get(id)!.name)).size).toBe(OPTIONS)
        expect(new Set(options.map(familyOf)).size).toBe(OPTIONS)
      }
    }
  })

  it('is the same for the same luck, and another one for another', () => {
    const pool = makePool(entries, models, ALL)
    expect(makeGame(pool, ALL, seeded(7))).toEqual(makeGame(pool, ALL, seeded(7)))
    expect(makeGame(pool, ALL, seeded(7))).not.toEqual(makeGame(pool, ALL, seeded(8)))
  })

  it('never fails at the ends of what luck can give', () => {
    const pool = makePool(entries, models, ALL)
    for (const luck of [0, 1 - Number.EPSILON]) {
      expect(makeGame(pool, ALL, () => luck).rounds).toHaveLength(ROUNDS)
    }
  })

  it('spreads the right one over the four places, in every game', () => {
    const total = [0, 0, 0, 0]
    for (const game of games(ALL, 400)) {
      const places = [0, 0, 0, 0]
      for (const { answer, options } of game.rounds) places[options.indexOf(answer)]++
      expect(Math.min(...places)).toBeGreaterThanOrEqual(2)
      expect(Math.max(...places)).toBeLessThanOrEqual(3)
      places.forEach((count, place) => (total[place] += count))
    }
    for (const count of total) expect(Math.abs(count - 1000)).toBeLessThan(80)
  })

  it('visits every region when it is about all of them', () => {
    for (const game of games(ALL, 60)) {
      expect(new Set(game.rounds.map(({ answer }) => byId.get(answer)!.gen)).size).toBe(9)
    }
  })

  it('never names the answer of another round as a wrong one', () => {
    for (const { rounds } of games(3, 60)) {
      const answers = new Set(rounds.map(({ answer }) => answer))
      for (const { answer, options } of rounds) {
        expect(options.filter((id) => id !== answer && answers.has(id))).toEqual([])
      }
    }
  })

  it('mixes in names that could be, and one that the type rules out', () => {
    let alike = 0
    let rounds = 0
    for (const region of REGIONS) {
      for (const game of games(region, 40)) {
        for (const { answer, options } of game.rounds) {
          const { types } = byId.get(answer)!
          const shared = options.filter(
            (id) => id !== answer && byId.get(id)!.types.some((type) => types.includes(type)),
          ).length
          expect(shared).toBeLessThan(OPTIONS - 1)
          rounds++
          if (shared) alike++
        }
      }
    }
    expect(alike / rounds).toBeGreaterThan(0.5)
    expect(alike / rounds).toBeLessThan(0.98)
  })
})

describe('playing', () => {
  const start = () => games(1, 1)[0]
  const wrongOf = ({ rounds, at }: Game) =>
    rounds[at].options.find((id) => id !== rounds[at].answer)!

  it('keeps the first choice and does not go on without one', () => {
    const game = start()
    expect(goOn(game)).toBe(game)
    const right = choose(game, game.rounds[0].answer)
    expect(right.rounds[0].chosen).toBe(game.rounds[0].answer)
    expect(game.rounds[0].chosen).toBeNull()
    expect(choose(right, wrongOf(right))).toBe(right)
    expect(goOn(right).at).toBe(1)
  })

  it('takes only one of the four names', () => {
    const game = start()
    expect(choose(game, 9999)).toBe(game)
  })

  it('gives clues only before the answer, and marks them once', () => {
    const game = askClue(start(), 'type')
    expect(game.rounds[0]).toMatchObject({ type: true, cry: false })
    expect(askClue(game, 'type')).toBe(game)
    const done = choose(game, game.rounds[0].answer)
    expect(askClue(done, 'cry')).toBe(done)
  })

  it('counts the right ones, the ones without help and the missed ones', () => {
    let game = start()
    const missed: number[] = []
    for (let i = 0; i < ROUNDS; i++) {
      expect(isOver(game)).toBe(false)
      if (i < 3) game = askClue(game, i ? 'cry' : 'type')
      const wrong = i === 2 || i === 9
      if (wrong) missed.push(game.rounds[i].answer)
      game = goOn(choose(game, wrong ? wrongOf(game) : game.rounds[i].answer))
    }
    expect(isOver(game)).toBe(true)
    expect(goOn(game)).toBe(game)
    expect(scoreOf(game)).toEqual({ right: 8, alone: 6, missed })
  })
})

describe('a saved game', () => {
  const known = new Set(entries.map(({ id }) => id))
  const read = (text: string | null) => parseGame(text, known)

  it('comes back as it was, at any moment', () => {
    let game = games(ALL, 1)[0]
    for (;;) {
      expect(read(JSON.stringify(game))).toEqual(game)
      if (isOver(game)) break
      game = goOn(choose(askClue(game, 'cry'), game.rounds[game.at].options[1]))
    }
  })

  const good = games(ALL, 1)[0]
  const first = good.rounds[0]
  const with0 = (change: object) => ({
    ...good,
    rounds: [{ ...first, ...change }, ...good.rounds.slice(1)],
  })
  it.each<[string, unknown]>([
    ['nothing', null],
    ['a list', []],
    ['an old version', { ...good, v: 0 }],
    ['no rounds', { ...good, rounds: undefined }],
    ['fewer rounds', { ...good, rounds: good.rounds.slice(1) }],
    ['a round that is not one', { ...good, rounds: [null, ...good.rounds.slice(1)] }],
    ['a place out of the game', { ...good, at: ROUNDS + 1 }],
    ['a place without answers before it', { ...good, at: 4 }],
    ['an unknown region', { ...good, region: 12 }],
    ['an unknown species', with0({ answer: 5000 })],
    ['an answer that is not offered', with0({ options: first.options.map((id) => id + 1000) })],
    ['three names', with0({ options: first.options.slice(0, 3) })],
    ['a repeated name', with0({ options: Array(4).fill(first.answer) })],
    ['a choice that was not offered', with0({ chosen: 9999 })],
  ])('is dropped when it holds %s', (_, broken) => {
    expect(read(JSON.stringify(broken))).toBeNull()
  })

  it('is dropped when it is cut or missing', () => {
    expect(read(JSON.stringify(good).slice(0, 80))).toBeNull()
    expect(read(null)).toBeNull()
  })
})
