// Dondozo
import { eye, mix, step } from '../paint.mjs'

const [BLUE, NAVY, WHITE] = ['#2f9eea', '#1f4f8e', '#e6e9f2']
/** Hexagons along the edge between both blues */
const steps = (z) => 0.035 * (Math.abs(((((z * 2.3) % 1) + 1) % 1) * 2 - 1) > 0.5 ? 1 : 0)

export default {
  file: 'pm0977_00_00',
  look: '0,0.6,1.3,1.5',
  pose: {
    whole: true,
    turn: Object.fromEntries(
      [1, 2, 3, 4, 5, 6].map((n) => [`tail_0${n}`, [n < 4 ? 7 : -9, n < 4 ? 14 : 22, 0]]),
    ),
  },
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      return eye(NAVY, p.z, p.y, {
        at: [1.412, 0.672],
        white: [0.052, 0.04],
        pupil: [0.021, 0.024, '#14161f', 0.006],
        edge: [0.01, '#122a52'],
        lid: (_, v) => v > 0.022,
      })
    }
    if (material === 'BodyA') return '#22a0f2'
    if (material === 'BodyAEnv') {
      if (p.y > 0.6) return WHITE
      return p.z > 0.95 && p.y > 0.36
        ? p.y > 0.505
          ? WHITE
          : NAVY
        : mix(WHITE, '#b9c0d8', step(-0.2, -1, n.y))
    }
    if (x > 0.52 || p.z < -1.36 || (p.z > 1.1 && p.y > 0.855)) return WHITE
    if (p.y < 0.24 && x > 0.4) return WHITE
    return p.y > 0.645 + steps(p.z) + step(0.4, -1.2, p.z) * -0.1 ? BLUE : NAVY
  },
}
