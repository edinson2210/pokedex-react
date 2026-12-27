import { describe, expect, it } from 'vitest'
import { ROUNDS } from './game'
import { finalWords, inARow, praise } from './words'

describe('the words of the game', () => {
  it('has something to say for every result, and only calls a perfect one perfect', () => {
    const said = Array.from({ length: ROUNDS + 1 }, (_, right) => finalWords(right))
    expect(said.every(Boolean)).toBe(true)
    expect(said.indexOf(finalWords(ROUNDS))).toBe(ROUNDS)
  })

  it('praises every round, not always the same way', () => {
    const said = Array.from({ length: ROUNDS }, (_, round) => praise(round))
    expect(said.every(Boolean)).toBe(true)
    expect(new Set(said).size).toBeGreaterThan(3)
  })

  it('counts one as one', () => {
    expect([inARow(1), inARow(3)]).toEqual(['1 seguido', '3 seguidos'])
  })
})
