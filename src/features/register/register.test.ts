import { describe, expect, it, vi } from 'vitest'
import { createRegister } from './register'

const KEY = 'pokedex-register'

function memory(content: Record<string, string> = {}) {
  const items = new Map(Object.entries(content))
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}
const stored = (storage: ReturnType<typeof memory>) =>
  JSON.parse(storage.items.get(KEY)!) as unknown

describe('register', () => {
  it('starts empty, without showing all in colour', () => {
    const register = createRegister(memory)
    expect([...register.read().seen]).toEqual([])
    expect(register.read().all).toBe(false)
  })

  it('keeps what it registers, with its version, for the next visit', () => {
    const storage = memory()
    const register = createRegister(() => storage)
    register.add(6)
    register.add(1)
    register.showAll(true)
    expect(stored(storage)).toEqual({ v: 1, seen: [1, 6], all: true })
    const later = createRegister(() => storage).read()
    expect([...later.seen]).toEqual([1, 6])
    expect(later.all).toBe(true)
  })

  it('gives a new state for each change and the same one when nothing changes', () => {
    const register = createRegister(memory)
    const told = vi.fn()
    const leave = register.subscribe(told)
    const empty = register.read()
    register.add(25)
    const one = register.read()
    expect(one).not.toBe(empty)
    expect(empty.seen.has(25)).toBe(false)
    expect(told).toHaveBeenCalledTimes(1)
    register.add(25)
    expect(register.read()).toBe(one)
    expect(told).toHaveBeenCalledTimes(1)
    leave()
    register.add(26)
    expect(told).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['not JSON', '{"v":1,"seen":[1'],
    ['null', 'null'],
    ['a list', '[1,2]'],
    ['no list inside', '{"v":1,"seen":7}'],
  ])('is empty when the storage holds %s, and works again', (_, broken) => {
    const storage = memory({ [KEY]: broken })
    const register = createRegister(() => storage)
    expect(register.read().seen.size).toBe(0)
    register.add(4)
    expect(stored(storage)).toEqual({ v: 1, seen: [4], all: false })
  })

  it('drops what is not the number of a species', () => {
    const storage = memory({ [KEY]: '{"v":1,"seen":[3,"4",null,-1,2.5,0,3],"all":"yes"}' })
    const { seen, all } = createRegister(() => storage).read()
    expect([...seen]).toEqual([3])
    expect(all).toBe(false)
  })

  it('works for the visit when the storage is blocked', () => {
    const register = createRegister(() => {
      throw new DOMException('Denied', 'SecurityError')
    })
    register.add(7)
    register.showAll(true)
    expect(register.read().seen.has(7)).toBe(true)
    expect(register.read().all).toBe(true)
  })

  it('works for the visit when the storage is full', () => {
    const storage = memory()
    storage.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError')
    }
    const register = createRegister(() => storage)
    register.add(7)
    register.add(8)
    expect([...register.read().seen]).toEqual([7, 8])
  })

  it('takes in what another tab wrote, and never loses it', () => {
    const storage = memory()
    const here = createRegister(() => storage)
    const there = createRegister(() => storage)
    here.add(1)
    // It has not been told yet
    there.add(2)
    expect(stored(storage)).toEqual({ v: 1, seen: [1, 2], all: false })
    const told = vi.fn()
    here.subscribe(told)
    here.sync()
    expect([...here.read().seen]).toEqual([1, 2])
    expect(told).toHaveBeenCalledTimes(1)
    here.sync()
    expect(told).toHaveBeenCalledTimes(1)
  })

  it('is empty again when another tab clears the storage', () => {
    const storage = memory()
    const register = createRegister(() => storage)
    register.add(1)
    storage.items.clear()
    register.sync()
    expect(register.read().seen.size).toBe(0)
  })

  it('remembers the ones the list has not coloured yet, only from this tab', () => {
    const storage = memory({ [KEY]: '{"v":1,"seen":[1],"all":false}' })
    const register = createRegister(() => storage)
    expect([...register.fresh()]).toEqual([])
    register.add(1)
    register.add(4)
    expect([...register.fresh()]).toEqual([4])
    register.settle()
    expect([...register.fresh()]).toEqual([])
  })

  it('announces a new one for a while', () => {
    vi.useFakeTimers()
    const register = createRegister(memory)
    register.add(4)
    expect(register.read().latest).toBe(4)
    vi.advanceTimersByTime(3000)
    register.add(5)
    expect(register.read().latest).toBe(5)
    vi.advanceTimersByTime(3000)
    expect(register.read().latest).toBe(5)
    vi.advanceTimersByTime(3000)
    expect(register.read().latest).toBeNull()
    register.add(4)
    expect(register.read().latest).toBeNull()
    vi.useRealTimers()
  })
})
