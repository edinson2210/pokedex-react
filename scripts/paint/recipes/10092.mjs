// Raticate, Alola form
import { eye, mix, oval, step } from '../paint.mjs'

const FUR = '#42453d'
const CREAM = '#f1e8cf'

export default {
  file: 'pm0020_61_00',
  pose: {
    turn: {
      Tail2: [12, 0, 0],
      Tail3: [18, 0, 0],
      Tail4: [22, 0, 0],
      Tail5: [24, 0, 0],
      Tail6: [20, 0, 0],
      Tail7: [16, 0, 0],
    },
  },
  size: ({ material }) => (/Body00|Eye/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      return eye(FUR, x, p.y, {
        at: [0.135, 0.778],
        white: [0.05, 0.034],
        iris: [0.024, 0.032, '#e01f3d', -0.012],
        pupil: [0.009, 0.014, '#2a0a10', -0.012],
        light: [-0.004, 0.012, 0.006],
        edge: [0.006, '#1c1d19'],
        lid: (u, v) => v > 0.012 + u * 0.35,
      })
    }
    if (material === 'BodyVco00')
      return mix('#ffffff', '#c9c4bd', 1 - step(0.001, 0.004, Math.abs(p.x)))
    if (material === 'Body01' || material === 'BodyVco01') return CREAM
    if (x > 0.3 && p.y > 0.66 && n.z > 0.35)
      return mix(FUR, '#8a5a3c', oval(x, p.y, 0.4, 0.82, 0.075, 0.12, 0.02))
    // Brown belly that ends in peaks
    const a = Math.atan2(p.x, p.y - 0.1)
    const peak = 0.27 + 0.05 * Math.abs(((((a * 3.2) % 1) + 1) % 1) * 2 - 1)
    return p.z > 0.6 && Math.hypot(p.x, p.y - 0.1) < peak ? '#7d5139' : FUR
  },
}
