import { describe, expect, it } from 'vitest'
import { createSwitch } from './switch'

describe('a switch', () => {
  const memory = () => {
    const kept = new Map<string, string>()
    return {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
    }
  }

  it('starts on, tells the changes and remembers them', () => {
    const storage = memory()
    const sound = createSwitch('sound', () => storage)
    let told = 0
    const leave = sound.subscribe(() => told++)
    expect(sound.read()).toBe(true)
    sound.set(false)
    expect([sound.read(), told]).toEqual([false, 1])
    leave()
    sound.set(true)
    sound.set(false)
    expect(told).toBe(1)
    expect(createSwitch('sound', () => storage).read()).toBe(false)
  })

  it('works for the visit when nothing can be saved', () => {
    const sound = createSwitch('sound', () => {
      throw new Error('blocked')
    })
    expect(sound.read()).toBe(true)
    sound.set(false)
    expect(sound.read()).toBe(false)
  })
})
