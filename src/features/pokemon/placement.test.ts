import { describe, expect, it } from 'vitest'
import { placeInWorld, placeInside, placeSubject, projectionBox } from './placement'

const SCREENS = [
  [1440, 860],
  [412, 890],
  [320, 568],
  [844, 390],
] as const

describe('the projector in a box of the page', () => {
  it.each(SCREENS)('is centred in it and does not go out, on %i x %i', (width, height) => {
    const box = { left: width * 0.1, top: height * 0.1, width: width * 0.8, height: height * 0.5 }
    const place = placeInside(width, height, box)
    expect(place.x).toBeCloseTo(0)
    const { size, left, top } = projectionBox(width, height, place)
    expect(left).toBeGreaterThanOrEqual(box.left)
    expect(left + size).toBeLessThanOrEqual(box.left + box.width)
    expect(top).toBeGreaterThanOrEqual(box.top)
    expect(top + size).toBeLessThanOrEqual(box.top + box.height)
  })

  it('never grows without limit', () => {
    const box = { left: 0, top: 0, width: 9000, height: 9000 }
    expect(placeInside(1440, 860, box).zoom).toBeLessThan(1.2)
    expect(placeInWorld(1440, 860, box, 1).zoom).toBeLessThan(2)
  })

  it('comes closer to somebody small, in its world', () => {
    const box = { left: 600, top: 0, width: 800, height: 700 }
    const zoom = (metres: number) => placeInWorld(1440, 860, box, metres).zoom
    expect(zoom(0.3)).toBeGreaterThan(zoom(1.7))
    expect(zoom(1.7)).toBeGreaterThan(zoom(9))
    expect(placeInWorld(1440, 860, box, 1).x).toBeCloseTo(1000 / 1440 - 0.5)
  })

  it('leaves the picture of the page of a Pokemon where it was', () => {
    const { size, left, top } = projectionBox(1440, 860, placeSubject(1440, 860, 864, 0))
    expect([size, left, top].map(Math.round)).toEqual([432, 684, 155])
  })
})
