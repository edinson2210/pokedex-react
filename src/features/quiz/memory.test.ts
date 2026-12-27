import { describe, expect, it, vi } from 'vitest'
import { ALL } from './game'
import { createMemory } from './memory'

const KEY = 'pokedex-quiz'

function storage(content: Record<string, string> = {}) {
  const items = new Map(Object.entries(content))
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}
const blocked = () => {
  throw new DOMException('Denied', 'SecurityError')
}

describe('what the device remembers of the game', () => {
  it('starts with all the regions, with sound and without a streak', () => {
    expect(createMemory(storage).read()).toEqual({ region: ALL, sound: true, streak: 0, best: 0 })
  })

  it('keeps the region and the sound for the next visit', () => {
    const kept = storage()
    const memory = createMemory(() => kept)
    memory.setRegion(4)
    memory.setSound(false)
    expect(createMemory(() => kept).read()).toMatchObject({ region: 4, sound: false })
  })

  it('counts the streak across games and keeps the best one ever', () => {
    const kept = storage()
    const memory = createMemory(() => kept)
    for (const right of [true, true, true, false, true]) memory.count(right)
    expect(memory.read()).toMatchObject({ streak: 1, best: 3 })
    const later = createMemory(() => kept)
    for (let i = 0; i < 3; i++) later.count(true)
    expect(later.read()).toMatchObject({ streak: 4, best: 4 })
  })

  it('gives a new state for each change and tells it', () => {
    const memory = createMemory(storage)
    const told = vi.fn()
    const leave = memory.subscribe(told)
    const before = memory.read()
    memory.setRegion(2)
    expect(memory.read()).not.toBe(before)
    expect(told).toHaveBeenCalledOnce()
    leave()
    memory.setRegion(3)
    expect(told).toHaveBeenCalledOnce()
  })

  it.each([
    ['not JSON', '{"v":1,"reg'],
    ['null', 'null'],
    ['nonsense', '{"v":1,"region":40,"sound":"loud","streak":-2,"best":"many"}'],
    ['an old version', '{"v":0,"region":3,"sound":false,"streak":5,"best":9}'],
  ])('starts again when the storage holds %s', (_, broken) => {
    const kept = storage({ [KEY]: broken })
    const memory = createMemory(() => kept)
    expect(memory.read()).toEqual({ region: ALL, sound: true, streak: 0, best: 0 })
    memory.count(true)
    expect(createMemory(() => kept).read().best).toBe(1)
  })

  it('never has a best streak under the current one', () => {
    const kept = storage({ [KEY]: '{"v":1,"region":0,"sound":true,"streak":7,"best":2}' })
    expect(createMemory(() => kept).read()).toMatchObject({ streak: 7, best: 7 })
  })

  it('works for the visit when the storage is blocked', () => {
    const memory = createMemory(blocked)
    memory.setRegion(5)
    memory.count(true)
    expect(memory.read()).toEqual({ region: 5, sound: true, streak: 1, best: 1 })
  })
})
