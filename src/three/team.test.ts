import { describe, expect, it } from 'vitest'
import { faceOf, rowsOf, seatsOf, softSize, takePhoto } from './team'
import type { Build, Reach } from './team'
import type { Free, View } from './pair'

const DESK: Free = { wide: 0.42, high: 0.2 }
const PHONE: Free = { wide: 0.2, high: 0.26 }
const LYING: Free = { wide: 0.5, high: 0.15 }
const SCREENS = [
  ['a desk', DESK],
  ['a phone', PHONE],
  ['a phone on its side', LYING],
] as const

const build = (metres: number, more: Partial<Build> = {}): Build => ({
  metres,
  giant: false,
  high: 2,
  wide: 1.5,
  ...more,
})
const TEAMS: [string, Build[]][] = [
  ['usual ones', [0.4, 1.7, 2.1, 0.6, 1, 6.5].map((metres) => build(metres))],
  ['equal ones', Array.from({ length: 6 }, () => build(1.7))],
  ['giants', Array.from({ length: 6 }, () => build(28, { giant: true }))],
  [
    'wide and thin ones',
    [
      build(14.5, { wide: 4.5, high: 2 }),
      build(0.1, { wide: 0.6 }),
      build(1.7, { wide: 3.2 }),
      build(8, { wide: 0.8 }),
      build(4.5, { wide: 4, high: 1.2 }),
      build(0.3),
    ],
  ],
]
/** As the show does: its size, and half of its width to each side */
const place = (builds: Build[], free: Free) => {
  const seats = seatsOf(builds, free)
  const reaches = builds.map((one): Reach => {
    const by = softSize(one) / Math.max(one.high, one.wide)
    const half = (one.wide * by) / 2
    return { left: half, right: half, near: half * 0.6, top: one.high * by, high: one.high * by }
  })
  const { spots, view } = takePhoto(seats, reaches, free)
  return { spots: spots.map((one) => one!), shot: view }
}

describe('sizes', () => {
  it('keep who is bigger, but nobody gets lost', () => {
    const sizes = [0.1, 0.4, 1.7, 6.5, 14.5].map((metres) => softSize(build(metres)))
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b))
    expect(sizes[4] / sizes[0]).toBeLessThan(2.6)
    const giant = softSize(build(28, { giant: true }))
    expect(giant).toBeGreaterThan(sizes[4])
    expect(giant / sizes[1]).toBeLessThan(3)
  })
})

describe('rows', () => {
  it('are two, or pairs on an upright phone, with the full ones behind', () => {
    expect([1, 2, 3, 4, 5, 6].map((count) => rowsOf(count, false))).toEqual([
      [1],
      [2],
      [3],
      [2, 2],
      [3, 2],
      [3, 3],
    ])
    expect([1, 2, 3, 4, 5, 6].map((count) => rowsOf(count, true))).toEqual([
      [1],
      [2],
      [1, 2],
      [2, 2],
      [1, 2, 2],
      [2, 2, 2],
    ])
  })

  it('have the big ones behind, and in each row the order of the team', () => {
    const metres = [0.4, 6.5, 1, 2, 0.6, 9]
    const seats = seatsOf(
      metres.map((one) => build(one)),
      DESK,
    ).map((seat) => seat!)
    expect(seats.map(({ row }) => row)).toEqual([1, 0, 1, 0, 1, 0])
    expect(seats[1].side).toBeLessThan(seats[3].side)
    expect(seats[3].side).toBeLessThan(seats[5].side)
  })

  it('leave an empty place without a seat', () => {
    expect(seatsOf([null, build(1), null], DESK).map((one) => one !== null)).toEqual([
      false,
      true,
      false,
    ])
  })
})

/** Where a point of the scene is in the picture, and how far */
function seen(shot: View, x: number, y: number, z: number) {
  const [s, c] = [Math.sin(shot.elevation), Math.cos(shot.elevation)]
  const away = shot.distance - (y - shot.y) * s - z * c
  return { u: (x - shot.x) / away, v: ((y - shot.y) * c - z * s) / away, away }
}

describe.each(SCREENS)('the photo, on %s', (_, free) => {
  it.each(TEAMS)('has all of the %s inside, and as big as they fit', (_name, builds) => {
    const { spots, shot } = place(builds, free)
    const points = spots.flatMap((one) => [
      seen(shot, one.x - one.left, 0, one.z),
      seen(shot, one.x + one.right, one.top, one.z),
    ])
    const [us, vs] = [points.map(({ u }) => u), points.map(({ v }) => v)]
    expect(Math.min(...us)).toBeGreaterThan(-free.wide)
    expect(Math.max(...us)).toBeLessThan(free.wide)
    expect(Math.min(...vs)).toBeGreaterThan(-free.high)
    expect(Math.max(...vs)).toBeLessThan(free.high)
    const fills = Math.max(
      (Math.max(...us) - Math.min(...us)) / free.wide,
      (Math.max(...vs) - Math.min(...vs)) / free.high,
    )
    expect(fills / 2).toBeGreaterThan(0.75)
  })

  it.each(TEAMS)('hides no face of the %s', (_name, builds) => {
    const { spots, shot } = place(builds, free)
    for (const own of spots) {
      const face = seen(shot, own.x, own.high * faceOf(own), own.z)
      for (const other of spots) {
        if (other.z <= own.z + 0.1) continue
        const low = seen(shot, other.x - other.left * 0.8, 0, other.z)
        const top = seen(shot, other.x + other.right * 0.8, other.high * 0.95, other.z)
        const hidden = face.u > low.u && face.u < top.u && face.v < top.v
        expect(hidden).toBe(false)
      }
    }
  })
})

describe('standing together', () => {
  it('nobody of a row is inside another', () => {
    for (const [, builds] of TEAMS) {
      const { spots } = place(builds, DESK)
      for (const a of spots) {
        for (const b of spots) {
          if (a === b || a.row !== b.row || a.x > b.x) continue
          expect(a.x + a.right * 0.8).toBeLessThan(b.x - b.left * 0.8 + 1e-6)
        }
      }
    }
  })
})
