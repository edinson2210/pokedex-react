// Golem, Alola form
import { eye, mix, step } from '../paint.mjs'

const SKIN = '#d5c6ba'
const IRON = '#2b343f'

export default {
  file: 'pm0076_61_00',
  glow: ({ material }) => /RockInc/.test(material),
  size: ({ material }) => (/A00|Eye|C00/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      return eye('#ffffff', x + (p.y - 0.47) * 0.2, p.y, {
        at: [0.063, 0.468],
        iris: [0.018, 0.024, '#dd2434'],
        pupil: [0.007, 0.011, '#2a0a10'],
        light: [-0.006, 0.008, 0.0035],
      })
    }
    if (/RockInc/.test(material)) return '#ffb02a'
    if (material === 'BodyC00') return mix('#a9ac98', '#74796b', step(0.2, -0.8, n.y))
    if (material === 'BodyA00') {
      const claw = x > 0.4 || (p.y < 0.05 && p.z > 0.02 && n.y < 0.75)
      return claw ? '#ffffff' : mix(SKIN, '#b19e90', step(0.1, -0.9, n.y))
    }
    return mix(IRON, '#46525f', step(0.2, 1, n.y))
  },
}
