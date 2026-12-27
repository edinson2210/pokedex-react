// Slither Wing
import { eye, mix, step } from '../paint.mjs'

const [WHITE, RED, NAVY, GREEN, LIME, GOLD] = [
  '#fbfaf9',
  '#ee4430',
  '#2d3569',
  '#1d9a80',
  '#b2e357',
  '#f3c04a',
]

export default {
  file: 'pm0988_00_00',
  look: '0,0.72,0.3,0.5',
  size: ({ material }) => (/B00|B02|A00/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyA00') return mix(WHITE, '#d2cfd8', step(0.1, -0.9, n.y))
    if (material === 'BodyB01') return RED
    if (material === 'BodyB00') {
      if (p.y < 0.65) return NAVY
      return eye(NAVY, x - (p.y - 0.705) * 0.45, p.y, {
        at: [0.043, 0.705],
        white: [0.013, 0.022, '#ffd64a'],
        pupil: [0.0035, 0.017, '#1a1c2e'],
        edge: [0.0045, RED],
      })
    }
    if (material === 'BodyA01') return NAVY
    if (material === 'BodyA02')
      return Math.abs(((((p.y * 13) % 1) + 1) % 1) - 0.5) < 0.04 ? '#14705e' : GREEN
    if (material === 'BodyB03') return LIME
    // Wings: red, golden at the tips, with green diamonds
    const [u, v] = [-(p.z - 0.05), p.y - 0.58]
    const far = Math.hypot(u, v)
    const [a, b] = [Math.atan2(v, u) * 2.6, far * 7.5]
    const diamond =
      Math.abs((((a % 1) + 1) % 1) - 0.5) * 1.5 + Math.abs((((b % 1) + 1) % 1) - 0.5) < 0.2
    return diamond && far > 0.13 && far < 0.4
      ? LIME
      : mix(RED, GOLD, step(v > 0.15 ? 0.34 : 0.27, v > 0.15 ? 0.46 : 0.37, far))
  },
}
