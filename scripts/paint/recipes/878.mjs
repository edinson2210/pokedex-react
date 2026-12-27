// Cufant
import { eye, line, mix, noise, oval, step } from '../paint.mjs'

const [ORANGE, TEAL, YELLOW] = ['#f5aa6b', '#13757c', '#f6dd9b']

export default {
  file: 'pm0878_00_00',
  look: '0,0.72,0.25,0.65',
  // The trunk goes up, as when it greets
  pose: {
    turn: Object.fromEntries(
      [2, 3, 4, 5, 6, 7, 8].map((n) => [`Nose${n}`, [n < 4 ? -38 : -22, 0, 0]]),
    ),
  },
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (!/BodySkin/.test(node)) {
      return eye('#ffffff', p.z, p.y, {
        at: [0.252, 0.727],
        iris: [0.027, 0.045, '#3d2a24', 0.002],
        pupil: [0.0085, 0.02, '#ffffff', 0.004, 0.006],
      })
    }
    if (material === 'Eye')
      return mix(ORANGE, '#5a3a2c', oval(p.z, p.y, 0.248, 0.731, 0.043, 0.064, 0.004))
    if (material === 'BodyVco01') return '#f8bb86'
    if (material === 'Mouth')
      return mix(
        ORANGE,
        '#8d3f38',
        line(
          x,
          p.y,
          [
            [0.07, 0.575],
            [0.12, 0.585],
            [0.165, 0.61],
          ],
          0.006,
          0.002,
        ),
      )
    if (p.z > 0.26 && p.y < 0.6 && x < 0.1) {
      const tip =
        p.z > 0.22 && p.y < 0.13 && p.z < 0.42 ? oval(x, p.y, 0, 0.05, 0.035, 0.03, 0.006) : 0
      return mix(p.y < 0.24 ? TEAL : ORANGE, '#f7fbfa', tip)
    }
    if (p.y < 0.27) {
      // A nail on each foot
      const [u, near] = [x - 0.12, p.z - (p.z > -0.03 ? 0.2 : -0.11)]
      const nail = near > -0.045 ? oval(u, p.y, 0, 0.11, 0.022, 0.05, 0.003) : 0
      const cap = near > -0.09 ? oval(u, p.y, 0, 0.11, 0.055, 0.1, 0.003) : 0
      return mix(mix(ORANGE, TEAL, cap), '#f7fbfa', nail)
    }
    if (p.y > 0.825 && p.z > 0) {
      const a = Math.atan2(p.x, p.z - 0.17)
      const zigzag = 0.95 + 0.028 * Math.abs(((((a * 1.6) % 1) + 1) % 1) * 2 - 1)
      return p.y > zigzag ? YELLOW : TEAL
    }
    if (p.z < -0.37) return TEAL
    const spot = noise(p.x * 5 + 2, p.y * 5, p.z * 5 + 3)
    if (p.z < 0.1 && p.y > 0.4 && spot > 0.68) return TEAL
    return mix(ORANGE, YELLOW, p.z > 0.12 ? oval(x, p.y, 0, 0.36, 0.13, 0.13, 0.01) : 0)
  },
}
