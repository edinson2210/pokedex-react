// Muk, Alola form
import { eye, noise } from '../paint.mjs'

const [YELLOW, BLUE, GREEN, PINK] = ['#f6d21f', '#2147b8', '#5f9583', '#f277c4']
/** From the ground up: until which height each colour goes */
const BODY = [
  [0.12, YELLOW],
  [0.15, BLUE],
  [0.215, GREEN],
  [0.24, BLUE],
  [0.345, PINK],
  [0.375, BLUE],
  [0.455, YELLOW],
  [0.5, BLUE],
  [9, GREEN],
]
const ARM = [
  [0.4, YELLOW],
  [0.44, BLUE],
  [0.66, GREEN],
  [0.71, BLUE],
  [9, PINK],
]

export default {
  file: 'pm0089_61_00',
  // A drop that falls in one of its films
  drop: ({ node, material }) => material === 'BodyA' && !/BodySkin/.test(node),
  size: ({ material }) => (material === 'BodyA' ? 1024 : 512),
  unwrap: ({ material }) => material === 'BodyA',
  paint({ material }, p) {
    const x = Math.abs(p.x)
    const y = p.y + (noise(p.x * 7, 1, p.z * 7) - 0.5) * 0.06
    const [, band] = (x > 0.29 && p.y > 0.34 ? ARM : BODY).find(([top]) => y < top)
    if (material === 'Eye') {
      return eye(p.y > 0.53 + x * 0.05 ? GREEN : BLUE, x, p.y, {
        at: [0.13, 0.55],
        white: [0.043, 0.024],
        iris: [0.012, 0.018, '#3b6fd0', -0.012],
        pupil: [0.0065, 0.011, '#0f1226', -0.012],
        edge: [0.005, '#1b2340'],
        lid: (u, v) => v > 0.004 + u * 0.3,
      })
    }
    if (material === 'BodyB') return p.y < 0.325 ? '#4f97ea' : '#232a3a'
    return /BodyC/.test(material) ? '#f7f5fa' : band
  },
}
