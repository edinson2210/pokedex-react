// Copperajah
import { eye, mix, noise, oval, step } from '../paint.mjs'

const [TEAL, ORANGE, LIGHT] = ['#0e6a66', '#f09a2c', '#33e0c4']

export default {
  file: 'pm0879_00_00',
  look: '0,0.72,0.1,0.65',
  pose: {
    turn: Object.fromEntries(
      [2, 3, 4, 5, 6, 7, 8].map((n) => [`Nose${n}`, [n < 6 ? -14 : 8, 0, 0]]),
    ),
  },
  // Its eyelids are closed in the file
  cut: ({ node, material }, p) =>
    /(Body|Head)Skin/.test(node) &&
    material === 'BodyVco00' &&
    p.z > 0.062 &&
    p.z < 0.162 &&
    p.y > 0.68 &&
    p.y < 0.762 &&
    Math.abs(p.x) > 0.11,
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (!/(Body|Head)Skin/.test(node)) {
      return eye('#ffffff', p.z, p.y, {
        at: [0.112, 0.722],
        pupil: [0.011, 0.015, '#1c1f1e', 0.006],
        lid: (u, v) => v > 0.01 + u * -0.3,
      })
    }
    if (material === 'Eye')
      return mix(ORANGE, '#1e4b48', oval(p.z, p.y, 0.107, 0.722, 0.038, 0.037, 0.004))
    if (material === 'Mouth') return '#d9736c'
    if (material === 'BodyVco03') return ORANGE
    if (material === 'BodyVco02') return mix(TEAL, '#155f63', noise(p.x * 14, p.y * 14, p.z * 14))
    if (material === 'BodyVco01') return p.y > 0.76 ? ORANGE : TEAL
    // Tusks
    if (x > 0.105 && p.z > 0.125 && p.z < 0.34 && p.y > 0.53 && p.y < 0.69) return '#f6f6f0'
    if (p.z > 0.16) {
      if (p.y < 0.215 || p.z > 0.86) return LIGHT
      const nail = Math.max(
        oval(p.x, p.z, 0, 0.75, 0.014, 0.085, 0.004),
        oval(x, p.z, 0.1, 0.76, 0.012, 0.065, 0.004),
      )
      if (n.y > 0.2 && nail > 0.5) return '#f6f6f0'
      return p.z < 0.42 && noise(p.x * 9, p.y * 9, p.z * 9 + 2) > 0.42 ? ORANGE : TEAL
    }
    if (p.y < 0.24) {
      const front = p.z > -0.2 ? p.z > 0.0 : p.z > -0.48
      const u = Math.abs(x - 0.137)
      const top = 0.125 - Math.abs(u - 0.028) * 1.1
      return front && u < 0.066
        ? p.y < top - 0.014
          ? '#f6f6f0'
          : p.y < top + 0.022
            ? ORANGE
            : TEAL
        : TEAL
    }
    const chest = (p.z > -0.03 && x < 0.11 && p.y < 0.62) || p.y < 0.3 + noise(1, 2, p.z * 9) * 0.1
    if (chest) return LIGHT
    const line = noise(p.x * 3, p.y * 7 + 5, p.z * 7)
    return x > 0.17 && p.z < -0.25 && Math.abs(line - 0.5) < 0.035 ? ORANGE : TEAL
  },
}
