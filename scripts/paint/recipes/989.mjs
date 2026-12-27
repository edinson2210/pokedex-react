// Sandy Shocks
import { eye, mix, noise, step } from '../paint.mjs'

const [SAND, BALL, METAL, RED, BLUE] = ['#38383d', '#a0c6da', '#c0c3c5', '#e0343c', '#2b8fe0']

export default {
  file: 'pm0989_00_00',
  look: '0,0.66,0.3,0.55',
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyB') return mix(SAND, '#55565d', noise(p.x * 60, p.y * 60, p.z * 60))
    if (material === 'EyeA')
      return eye(mix(BALL, '#8a72b8', step(0.755, 0.775, p.y)), p.x, p.y, {
        at: [0, 0.748],
        white: [0.038, 0.038, '#ffe735'],
        pupil: [0.0085, 0.0085, '#191a1e'],
        edge: [0.004, '#54606a'],
      })
    if (/Eye/.test(material))
      return eye(BALL, x, p.y, {
        at: [0.106, 0.516],
        white: [0.036, 0.036, '#ffe735'],
        pupil: [0.0085, 0.0085, '#191a1e', -0.006, 0.002],
        edge: [0.004, '#54606a'],
      })
    if (material === 'BodyA00') return mix(BALL, '#7ba3ba', step(0.1, -0.9, n.y))
    if (/BodyA0[45]/.test(material)) {
      // Magnets: a red pole and a blue one
      if (p.y < 0.42) return p.y < 0.185 ? (p.z > 0.2 ? BLUE : RED) : METAL
      if (x > 0.05) return x > 0.195 ? (p.y > 0.73 ? RED : BLUE) : METAL
      const high = p.y > 0.655 ? p.y > 0.735 : p.y > 0.585
      return p.z < 0.045 ? (high ? RED : BLUE) : METAL
    }
    return '#d2d5d7'
  },
}
