import { describe, expect, it } from 'vitest'
import { distribution, share, standing } from './ranks'

describe('share', () => {
  it('is the percentage that is strictly lower, rounded down', () => {
    expect(share(30, [10, 20, 30, 40])).toBe(50)
    expect(share(30, [30, 30, 30])).toBe(0)
    expect(share(50, [10, 20, 30])).toBe(100)
  })
  it('never says 100 while another one is as good', () => {
    expect(share(9, [...Array<number>(999).fill(1), 9])).toBe(99)
  })
})

describe('standing', () => {
  const values = [10, 20, 20, 40]
  it('counts how many are above', () => {
    expect(standing(40, values)).toBe('Ninguno de los 4 lo supera.')
    expect(standing(20, values)).toBe('Solo 1 de los 4 lo supera.')
    expect(standing(10, values)).toBe('3 de los 4 lo superan.')
    expect(standing(20, [10, 10, 10, 10, 10, 20, 30, 30])).toBe('Solo 2 de los 8 lo superan.')
  })
})

describe('distribution', () => {
  it('counts by steps and keeps the extremes in the last one', () => {
    expect(distribution([0, 9, 10, 25, 255], 10, 30)).toEqual([2, 1, 2])
  })
})
