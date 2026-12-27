import { describe, expect, it } from 'vitest'
import { TYPE_ORDER, TYPE_THEME } from './pokemonTypes'

const ROOM = '#05070f'
const INK = '#0a0d16'

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (light + 0.05) / (dark + 0.05)
}

describe('type light', () => {
  it.each(TYPE_ORDER)('%s reads as text on the room and as a base for dark ink', (type) => {
    expect(contrast(TYPE_THEME[type].light, ROOM)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(TYPE_THEME[type].light, INK)).toBeGreaterThanOrEqual(4.5)
  })
})
