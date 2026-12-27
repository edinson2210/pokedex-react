import { describe, expect, it } from 'vitest'
import type { DexDetail, DexEntry } from '../../data/types'
import { isGiant } from '../pokemon/bodies'
import { GIANTS, surprise } from './surprise'

const index = import.meta.glob<DexEntry[]>('../../../public/data/index.json', {
  import: 'default',
  eager: true,
})
const details = import.meta.glob<DexDetail>('../../../public/data/p/*.json', {
  import: 'default',
  eager: true,
})
const entries = Object.values(index)[0]
const forms = Object.values(details).flatMap((detail) => detail.forms)
const heights = new Map([...entries, ...forms].map(({ slug, height }) => [slug, height]))

/** The same numbers every time */
function luck(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

describe('surprise', () => {
  it('knows only giants that exist', () => {
    const real = new Set(forms.map(({ slug }) => slug))
    for (const slug of GIANTS) {
      expect(real.has(slug), slug).toBe(true)
      expect(isGiant(slug), slug).toBe(true)
    }
  })

  it('never repeats the last pair, in any order', () => {
    const next = luck(7)
    let last: [string, string] = ['pikachu', 'charizard-gmax']
    for (let i = 0; i < 3000; i++) {
      const pair = surprise(entries, last, next)
      expect([...pair].sort()).not.toEqual([...last].sort())
      expect(pair[0]).not.toBe(pair[1])
      for (const slug of pair) expect(heights.has(slug), slug).toBe(true)
      last = pair
    }
  })

  it('likes funny contrasts, without being always the same', () => {
    const next = luck(11)
    let last: [string, string] = ['', '']
    const ratios: number[] = []
    const seen = new Set<string>()
    for (let i = 0; i < 1000; i++) {
      last = surprise(entries, last, next)
      const [a, b] = last.map((slug) => heights.get(slug)!)
      ratios.push(Math.max(a, b) / Math.min(a, b))
      for (const slug of last) seen.add(slug)
    }
    expect(ratios.filter((ratio) => ratio >= 8).length).toBeGreaterThan(700)
    expect(seen.size).toBeGreaterThan(150)
  })

  it('still finds one when luck insists on the last', () => {
    const same = () => 0
    const first = surprise(entries, ['', ''], same)
    expect([...surprise(entries, first, same)].sort()).not.toEqual([...first].sort())
  })
})
