// Arctovish
import { line, mix, oval, step } from '../paint.mjs'

const [ICE, WHITE, NAVY] = ['#a6d5f5', '#eef5fb', '#3c6db8']

export default {
  file: 'pm0883_00_00',
  look: '0,0.72,0.3,0.8',
  size: ({ material }) => (material === 'Eye' ? 256 : 1024),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye')
      return Math.abs(p.z - 0.376) < 0.019 && Math.abs(p.y - 0.904) < 0.0085 ? '#17171a' : '#ffffff'
    if (material === 'BodySpcVco00' || material === 'BodySpcVco01') {
      if (x > 0.33) return WHITE
      const white = p.z > 0.3 ? oval(x, p.y, 0, 0.84, 0.17, 0.09, 0.006) : 0
      const chin =
        p.z > 0.3 && p.y < 0.79 + 0.03 * Math.cos(x * 20)
          ? oval(x, p.y, 0, 0.74, 0.155, 0.22, 0.005)
          : 0
      const ray = line(
        x,
        p.y,
        [
          [0.06, 0.45],
          [0.03, 0.33],
        ],
        0.0025,
        0.001,
      )
      return mix(
        mix(mix(mix(ICE, '#7db6e2', step(0, -0.9, n.y)), WHITE, white), NAVY, chin),
        '#6b9fcf',
        p.z > 0.2 ? ray : 0,
      )
    }
    if (material === 'BodySpc') return '#2f9fe0'
    if (material === 'Body') return mix('#e3edf7', '#b5cfe6', step(0.62, 0.45, p.y))
    if (p.z < -0.2) return '#1b7fbd'
    const dots =
      Math.hypot(((((p.z * 28) % 1) + 1) % 1) - 0.5, ((((p.y * 28) % 1) + 1) % 1) - 0.5) < 0.3 &&
      p.y > 0.08 &&
      p.y < 0.16
    return p.y < 0.07 || dots ? WHITE : '#1b7fbd'
  },
}
