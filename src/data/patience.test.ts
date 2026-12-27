import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { patiently, QUIET, Stalled } from './patience'

const never = () => new Promise<never>(() => {})

describe('patiently', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('gives what arrives and forgets its clock', async () => {
    const stop = vi.fn()
    await expect(patiently(async () => 'here', stop)).resolves.toBe('here')
    await vi.advanceTimersByTimeAsync(QUIET * 3)
    expect(stop).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('passes on a failure as it is', async () => {
    const work = () => Promise.reject(new TypeError('offline'))
    await expect(patiently(work)).rejects.toThrow('offline')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('gives up on whoever says nothing, and tells it to stop', async () => {
    const stop = vi.fn()
    const end = expect(patiently(never, stop)).rejects.toBeInstanceOf(Stalled)
    await vi.advanceTimersByTimeAsync(QUIET - 1)
    expect(stop).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    await end
    expect(stop).toHaveBeenCalledOnce()
  })

  it('waits as long as it takes for whoever is slow but goes on', async () => {
    let done: (value: string) => void = () => {}
    let alive = () => {}
    const slow = patiently((sign) => {
      alive = sign
      return new Promise<string>((resolve) => (done = resolve))
    })
    for (let i = 0; i < 10; i++) {
      await vi.advanceTimersByTimeAsync(QUIET * 0.9)
      alive()
    }
    done('at last')
    await expect(slow).resolves.toBe('at last')
  })
})
