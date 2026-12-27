// Dreepy
import { eye, mix, step } from '../paint.mjs'

const [MINT, GREEN, PINK] = ['#93d8b2', '#47786c', '#ee5a7c']

export default {
  file: 'pm0885_00_00',
  look: '0,0.93,0.1,0.45',
  pose: {
    turn: {
      Spine1: [14, 0, 0],
      Tail1: [20, 0, 0],
      Tail2: [22, 0, 0],
      Tail3: [18, 0, 0],
      Tail4: [-24, 0, 0],
    },
  },
  size: ({ material }) => (material === 'Eye' ? 512 : 1024),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      return eye(PINK, x, p.y, {
        at: [0.059, 0.962],
        white: [0.027, 0.036, '#ffec5c'],
        pupil: [0.0045, 0.0065, '#1b1c16', 0.002, 0.001],
        edge: [0.0015, '#7a4a3a'],
      })
    }
    if (material === 'Body01') return x > 0.19 ? PINK : mix(GREEN, '#5d9384', step(0, 1, n.y))
    if (material === 'Body02') return PINK
    if (p.y > 0.8 && x > 0.098) return PINK
    return mix(MINT, '#6fb793', step(0.1, -0.9, n.y))
  },
}
