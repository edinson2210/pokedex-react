// Bellibolt
import { eye, line, mix, oval, step } from '../paint.mjs'

const [GREEN, BROWN, ORANGE, YELLOW] = ['#219c82', '#70675d', '#ea9c3e', '#ffdc30']

export default {
  file: 'pm0939_00_00',
  look: '0,0.8,0.2,0.75',
  drop: ({ material }) => material === 'Lightning',
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyTra') {
      const r = Math.hypot(p.x, p.y - 0.43)
      const glass = mix(BROWN, '#8f867b', step(0.6, 1, n.y * 0.6 + n.z * 0.7) * 0.6)
      return mix(mix(glass, YELLOW, step(0.094, 0.09, r)), '#fffbd0', step(0.075, 0.02, r))
    }
    if (material === 'Body01') return YELLOW
    if (material === 'Eye' || material === 'Mouth') {
      const path = [
        [0, 0.79],
        [0.06, 0.794],
        [0.11, 0.806],
        [0.14, 0.818],
      ]
      const wide = 0.0135 * (1 - x * 3.5)
      let color = mix(GREEN, ORANGE, oval(x, p.y, 0.05, 0.868, 0.0135, 0.0235, 0.002))
      color = mix(color, YELLOW, oval(x, p.y, 0.05, 0.868, 0.011, 0.02, 0.002))
      color = mix(color, ORANGE, line(x, p.y, path, wide + 0.004, 0.0015))
      color = mix(color, '#e88b86', line(x, p.y, path, wide - 0.001, 0.0015))
      return mix(color, YELLOW, oval(x, p.y, 0.15, 0.822, 0.017, 0.017, 0.002))
    }
    if (!/BodySkin/.test(node)) return ORANGE
    // The bulbs that look like eyes
    if (x > 0.2 && Math.hypot(x - 0.27, p.y - 0.825, p.z - 0.07) < 0.1) {
      return eye('#e9ecee', x, p.y, {
        at: [0.268, 0.838],
        iris: [0.021, 0.03, YELLOW],
        pupil: [0.0115, 0.019, '#16181a'],
      })
    }
    const top = p.y > 0.95 ? oval(p.x, p.z, 0, -0.03, 0.12, 0.08, 0.006) : 0
    const side = x > 0.3 && p.y < 0.3 ? oval(p.z, p.y, 0.08, 0.17, 0.08, 0.055, 0.006) : 0
    return mix(mix(GREEN, '#167461', step(0, -0.9, n.y)), ORANGE, Math.max(top, side))
  },
}
