import { describe, expect, it } from 'vitest'

const sources = import.meta.glob<string>(['../*.ts', './*.ts', '!../*.test.ts', '!./*.test.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

describe('shaders', () => {
  // GLSL leaves the result undefined, and some phones draw nonsense. Use 1.-smoothstep(low,high,x).
  it('never give smoothstep its limits in reverse', () => {
    const wrong = Object.entries(sources).flatMap(([file, source]) =>
      [...source.matchAll(/smoothstep\((-?[\d.]+),\s*(-?[\d.]+),/g)]
        .filter(([, low, high]) => Number(low) >= Number(high))
        .map(([call]) => `${file}: ${call}`),
    )
    expect(Object.keys(sources).length).toBeGreaterThan(20)
    expect(wrong).toEqual([])
  })
})
