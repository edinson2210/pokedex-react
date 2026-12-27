import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COLOUR, EMPTY, HOLOGRAM, Sequence, Track, WORLD } from './sequence'
import type { Phase } from './types'

const settle = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve()
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

/** Figures and worlds are strings; figures named in `slow` wait until resolved by hand */
function setup() {
  const slow = new Map<string, ReturnType<typeof deferred<string>>>()
  const crew = {
    figure: vi.fn((s: string) => slow.get(s)?.promise ?? Promise.resolve(`figure ${s}`)),
    world: vi.fn((s: string) => Promise.resolve(`world ${s}`)),
    prepare: vi.fn(() => Promise.resolve()),
    same: (a: string, b: string) => a === b,
  }
  const sequence = new Sequence<string, string, string>(crew)
  const phases: Phase[] = []
  sequence.onPhase((phase) => phases.push(phase))
  const run = async (seconds: number, check?: () => void) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      sequence.tick(1 / 60)
      check?.()
      await settle()
    }
  }
  return { slow, crew, sequence, phases, run }
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe('Track', () => {
  it('opens the world in 3 to 4 seconds', () => {
    const track = new Track()
    track.goal = WORLD
    let seconds = 0
    while (track.position < WORLD) {
      track.advance(1 / 60)
      seconds += 1 / 60
    }
    expect(seconds).toBeGreaterThan(3)
    expect(seconds).toBeLessThan(4)
  })

  it('gets to the same place whatever the frame rate', () => {
    const fine = new Track()
    const coarse = new Track()
    fine.goal = coarse.goal = WORLD
    for (let i = 0; i < 200; i++) fine.advance(0.01)
    for (let i = 0; i < 4; i++) coarse.advance(0.5)
    expect(coarse.position).toBeCloseTo(fine.position, 5)
  })

  it('never jumps when the goal changes half way', () => {
    const track = new Track()
    let last = 0
    for (let i = 0; i < 600; i++) {
      track.goal = [WORLD, EMPTY, HOLOGRAM][Math.floor(i / 47) % 3]
      track.advance(1 / 60)
      expect(Math.abs(track.position - last)).toBeLessThan(0.07)
      last = track.position
    }
  })

  it('waits at the limit and goes on when it is lifted', () => {
    const track = new Track()
    track.goal = WORLD
    track.advance(30, COLOUR)
    expect(track.position).toBe(COLOUR)
    track.advance(30)
    expect(track.position).toBe(WORLD)
  })
})

describe('Sequence', () => {
  it('keeps the projector empty for as long as it was asked, once', async () => {
    const { sequence, run } = setup()
    void sequence.show('a', 'hologram', 0.45)
    await settle()
    await run(0.4, () => expect(sequence.track.position).toBe(EMPTY))
    expect(sequence.phase).toBe('hologram')
    await run(1.1)
    expect(sequence.track.position).toBe(HOLOGRAM)
    void sequence.show('b', 'hologram')
    await run(0.6)
    expect(sequence.track.position).toBeGreaterThan(EMPTY)
  })

  it('goes through every phase once and resolves when the world is open', async () => {
    const { sequence, phases, run } = setup()
    const done = vi.fn()
    void sequence.show('6').then(done)
    await run(3)
    expect(done).not.toHaveBeenCalled()
    await run(1.5)
    expect(done).toHaveBeenCalledOnce()
    expect(phases).toEqual(['hologram', 'scan', 'world'])
  })

  it('stops at the hologram without loading a world, and loads it on go', async () => {
    const { sequence, crew, run } = setup()
    void sequence.show('6', 'hologram')
    await run(5)
    expect(sequence.phase).toBe('hologram')
    expect(sequence.track.position).toBe(HOLOGRAM)
    expect(crew.world).not.toHaveBeenCalled()
    sequence.go('world')
    await run(4)
    expect(sequence.phase).toBe('world')
    expect(crew.world).toHaveBeenCalledOnce()
    sequence.go('hologram')
    await run(3)
    expect(sequence.phase).toBe('hologram')
  })

  it('ignores a load that finishes after another subject was asked for', async () => {
    const { sequence, slow, run } = setup()
    slow.set('slow', deferred())
    const first = vi.fn()
    void sequence.show('slow').then(first)
    await run(0.5)
    void sequence.show('1')
    await settle()
    expect(first).toHaveBeenCalledOnce()
    await run(1)
    slow.get('slow')!.resolve('figure slow')
    await run(4)
    expect(sequence.figure).toBe('figure 1')
    expect(sequence.world).toBe('world 1')
  })

  it('ignores a load that fails after another subject was asked for', async () => {
    const { sequence, slow, phases, run } = setup()
    slow.set('slow', deferred())
    void sequence.show('slow')
    await run(0.2)
    void sequence.show('1')
    slow.get('slow')!.reject(new Error('late'))
    await run(5)
    expect(phases).not.toContain('error')
    expect(sequence.phase).toBe('world')
  })

  it('only swaps subjects on an empty projector', async () => {
    const { sequence, run } = setup()
    void sequence.show('6')
    await run(2.9)
    expect(sequence.track.open).toBeGreaterThan(0)
    void sequence.show('130')
    expect(sequence.phase).toBe('loading')
    let last = sequence.figure
    let lastPosition = sequence.track.position
    await run(6, () => {
      if (sequence.figure !== last && last !== null) expect(sequence.track.position).toBe(EMPTY)
      expect(Math.abs(sequence.track.position - lastPosition)).toBeLessThan(0.07)
      last = sequence.figure
      lastPosition = sequence.track.position
    })
    expect(sequence.figure).toBe('figure 130')
    expect(sequence.phase).toBe('world')
  })

  it('survives a burst of calls and ends in the last one', async () => {
    const { sequence, crew, run } = setup()
    for (const s of ['1', '6', '94', '130', '6', '25']) {
      void sequence.show(s)
      await run(0.4)
      sequence.go(s === '94' ? 'hologram' : 'world')
    }
    await run(6)
    expect(sequence.figure).toBe('figure 25')
    expect(sequence.phase).toBe('world')
    expect(crew.prepare).toHaveBeenLastCalledWith('figure 25', 'world 25')
  })

  it('does not start again when the same subject is asked for', async () => {
    const { sequence, crew, run } = setup()
    void sequence.show('6')
    await run(5)
    await Promise.race([sequence.show('6'), run(0.1)])
    expect(sequence.phase).toBe('world')
    expect(crew.figure).toHaveBeenCalledOnce()
  })

  it('tells when a subject cannot be loaded, resolves, and lets it be tried again', async () => {
    const { sequence, slow, run } = setup()
    slow.set('6', deferred())
    slow.get('6')!.reject(new Error('404'))
    const done = vi.fn()
    void sequence.show('6').then(done)
    await run(0.2)
    expect(sequence.phase).toBe('error')
    expect(done).toHaveBeenCalledOnce()
    slow.clear()
    void sequence.show('6')
    await run(5)
    expect(sequence.phase).toBe('world')
  })

  it('stays as a hologram when the world cannot be loaded', async () => {
    const { sequence, crew, run } = setup()
    crew.world.mockRejectedValue(new Error('chunk'))
    const done = vi.fn()
    void sequence.show('6').then(done)
    await run(5)
    expect(sequence.phase).toBe('hologram')
    expect(sequence.track.position).toBe(HOLOGRAM)
    expect(done).toHaveBeenCalledOnce()
  })

  it('cuts straight to the world without animation', async () => {
    const { sequence, phases } = setup()
    void sequence.show('6')
    for (let i = 0; i < 4; i++) {
      sequence.tick(1 / 60, true)
      await settle()
    }
    expect(sequence.track.position).toBe(WORLD)
    expect(phases.at(-1)).toBe('world')
  })

  it('gets the world of a secret one while it waits as a hologram', async () => {
    const { sequence, crew, run } = setup()
    void sequence.show('6', 'hologram', 0, true)
    await run(5)
    expect(sequence.phase).toBe('hologram')
    expect(sequence.track.position).toBe(HOLOGRAM)
    expect(crew.world).toHaveBeenCalledOnce()
    expect(crew.prepare).toHaveBeenLastCalledWith('figure 6', 'world 6')
    sequence.go('world')
    await run(3.2)
    expect(sequence.phase).toBe('world')
    expect(crew.world).toHaveBeenCalledOnce()
  })

  it('shows the hologram of a secret one before asking for its world', async () => {
    const { sequence, crew, run } = setup()
    crew.world.mockReturnValue(new Promise(() => {}))
    void sequence.show('6', 'hologram', 0, true)
    await run(1.2)
    expect(sequence.track.position).toBe(HOLOGRAM)
  })

  it('reveals a secret one in colour when its world cannot be loaded', async () => {
    const { sequence, crew, run } = setup()
    crew.world.mockRejectedValue(new Error('offline'))
    void sequence.show('6', 'hologram', 0, true)
    await run(2)
    expect(sequence.track.position).toBe(HOLOGRAM)
    const done = vi.fn()
    void sequence.go('world')
    void sequence.show('6', 'world', 0, true).then(done)
    await run(3)
    expect(sequence.track.position).toBe(COLOUR)
    expect(done).toHaveBeenCalledOnce()
    // And makes room for the next one as always
    void sequence.show('25', 'hologram', 0, true)
    await run(3)
    expect(sequence.figure).toBe('figure 25')
  })

  it('makes room faster for a secret one', async () => {
    const seconds = async (secret: boolean) => {
      const { sequence, run } = setup()
      void sequence.show('6')
      await run(5)
      void sequence.show('25', 'hologram', 0, secret)
      let time = 0
      while (sequence.figure !== 'figure 25' && time < 5) {
        await run(1 / 60)
        time += 1 / 60
      }
      return time
    }
    expect(await seconds(true)).toBeLessThan((await seconds(false)) * 0.75)
  })

  it('stops telling phases after dispose', async () => {
    const { sequence, phases, run } = setup()
    void sequence.show('6')
    sequence.dispose()
    await run(1)
    expect(phases).toEqual([])
    expect(sequence.figure).toBeNull()
  })
})
