import { describe, expect, it, vi } from 'vitest'
import { Cache } from './cache'
import { PixelBudget, pickQuality } from './quality'

const feed = (budget: PixelBudget, ms: number, seconds: number) => {
  let changes = 0
  for (let t = 0; t < seconds * 1000; t += ms) if (budget.sample(ms / 1000)) changes++
  return changes
}

describe('pickQuality', () => {
  it('is low for phones, weak machines and software rendering', () => {
    const good = { side: 900, cores: 8, memory: 8 }
    expect(pickQuality(good)).toBe('high')
    expect(pickQuality({ side: 900, cores: 8 })).toBe('high')
    expect(pickQuality({ ...good, side: 412 })).toBe('low')
    expect(pickQuality({ ...good, cores: 4 })).toBe('low')
    expect(pickQuality({ ...good, memory: 4 })).toBe('low')
    expect(pickQuality({ ...good, gpu: 'Google SwiftShader' })).toBe('low')
  })
})

describe('PixelBudget', () => {
  it('stays at the top with good frames', () => {
    const budget = new PixelBudget()
    expect(feed(budget, 16.7, 60)).toBe(0)
    expect(budget.scale).toBe(1)
  })

  it('goes down when frames are slow, and up again after a good while', () => {
    const budget = new PixelBudget()
    feed(budget, 30, 1.2)
    expect(budget.scale).toBeLessThan(1)
    const lowered = budget.scale
    feed(budget, 16.7, 3)
    expect(budget.scale).toBe(lowered)
    feed(budget, 16.7, 6)
    expect(budget.scale).toBe(1)
  })

  it('does nothing between the two limits', () => {
    const budget = new PixelBudget()
    feed(budget, 30, 1.2)
    expect(feed(budget, 21, 60)).toBe(0)
  })

  it('changes less and less often when the top ratio is always too slow', () => {
    const budget = new PixelBudget()
    const during = (seconds: number) => {
      let changes = 0
      for (let t = 0; t < seconds;) {
        const ms = budget.scale === 1 ? 26 : 16.7
        if (budget.sample(ms / 1000)) changes++
        t += ms / 1000
      }
      return changes
    }
    const early = during(60)
    during(120)
    expect(during(60)).toBeLessThan(early)
  })

  it('gives the pixels back when fewer do not help, such as in battery saving', () => {
    const budget = new PixelBudget()
    feed(budget, 33.3, 10)
    expect(budget.scale).toBe(1)
    expect(feed(budget, 33.3, 60)).toBe(0)
  })

  it('ignores the gap left by a hidden tab', () => {
    const budget = new PixelBudget()
    expect(budget.sample(12)).toBe(false)
    expect(budget.scale).toBe(1)
  })
})

describe('Cache', () => {
  it('disposes the oldest one that is not in use', async () => {
    const dispose = vi.fn()
    const cache = new Cache<string>(2, dispose)
    for (const key of ['a', 'b', 'c']) await cache.get(key, () => Promise.resolve(key))
    await cache.get('a', () => Promise.reject(new Error('it was cached')))
    cache.trim(new Set(['b']))
    expect(dispose.mock.calls).toEqual([['c']])
  })

  it('disposes at once what is loaded, and on arrival what was not', async () => {
    const dispose = vi.fn()
    const cache = new Cache<string>(2, dispose)
    await cache.get('a', () => Promise.resolve('a'))
    let arrive: (value: string) => void = () => {}
    const late = cache.get('b', () => new Promise<string>((resolve) => (arrive = resolve)))
    cache.clear()
    expect(dispose.mock.calls).toEqual([['a']])
    arrive('b')
    await late
    expect(dispose.mock.calls).toEqual([['a'], ['b']])
  })

  it('does not remember failures', async () => {
    const cache = new Cache<string>(2, () => {})
    await expect(cache.get('a', () => Promise.reject(new Error('no')))).rejects.toThrow('no')
    await expect(cache.get('a', () => Promise.resolve('yes'))).resolves.toBe('yes')
  })
})
