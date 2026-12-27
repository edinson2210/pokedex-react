// Tornadus, therian form
import { eye, mix, oval, roll, step } from '../paint.mjs'

const [GREEN, SHADE, PURPLE, WHITE] = ['#3f8a2c', '#2c651f', '#8468b0', '#f6f6f8']

export default {
  file: 'pm0641_12_00',
  look: '0,0.75,0.7,0.35',
  drop: ({ node }) => /CloseWing/.test(node),
  size: ({ material }) => (/B01|A00|Eye/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Cloud/.test(node)) return mix(WHITE, '#cfd2dc', step(0.1, -0.9, n.y))
    if (material === 'BodyB00') return PURPLE
    if (material === 'BodyB01')
      return x > 0.7 + (p.y - 0.6) * 0.35 ? PURPLE : mix(GREEN, SHADE, step(0.2, -0.8, n.z))
    if (material === 'BodyA01') return WHITE
    if (material === 'BodyAVco') {
      if (p.z > 0.4) return p.y > 0.6 ? WHITE : PURPLE
      return p.y > 0.325 && p.z > -0.62 ? '#f2b134' : mix(PURPLE, '#67508f', step(0.1, -0.9, n.y))
    }
    if (material === 'Eye')
      return eye(GREEN, x, p.y, {
        at: [0.04, 0.745],
        edge: [0.003, '#1d2a18'],
        white: [0.021, 0.0145, '#f6d63a'],
        pupil: [0.0045, 0.0055, '#1d1d1d', -0.004],
      })
    if (p.y > 0.79 && x > 0.02) return PURPLE
    if (p.y < 0.028) return PURPLE
    let color = mix(GREEN, SHADE, step(0, -0.9, n.y))
    if (p.z > 0.55) {
      color = mix(color, PURPLE, oval(x, p.y, 0.035, 0.475, 0.05, 0.062, 0.004))
      color = mix(color, '#d8262c', oval(x, p.y, 0, 0.345, 0.012, 0.022, 0.002))
    }
    return color
  },
  move({ material }, p, n) {
    if (material === 'BodyAVco') roll(p, n, { from: 0.12, level: 0.28, radius: 0.36, turn: 2.2 })
  },
}
