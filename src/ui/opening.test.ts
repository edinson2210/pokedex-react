import { describe, expect, it } from 'vitest'
import { opensLid } from './opening'

const memory = () => {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}

describe('the lid', () => {
  it('opens the first time ever, and never again', () => {
    const storage = memory()
    expect(opensLid(() => storage, true)).toBe(true)
    expect(opensLid(() => storage, true)).toBe(false)
  })

  it('does not open later when the first visit could not show it', () => {
    const storage = memory()
    expect(opensLid(() => storage, false)).toBe(false)
    expect(opensLid(() => storage, true)).toBe(false)
  })

  it('stays open when nothing can be remembered, or it would open every time', () => {
    const blocked = () => {
      throw new DOMException('Denied', 'SecurityError')
    }
    expect(opensLid(blocked, true)).toBe(false)
    const full = { getItem: () => null, setItem: blocked }
    expect(opensLid(() => full, true)).toBe(false)
  })
})
