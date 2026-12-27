// Wormadam, in what others threw away
import { mix, step } from '../paint.mjs'
import { head } from './10004.mjs'

export default {
  file: 'pm0413_13_00',
  look: '0,0.45,0.2,0.3',
  size: ({ material }) => (material === 'Eye' ? 1024 : 512),
  paint(part, p, n) {
    if (part.material === 'BodyD00') return mix('#f7adc4', '#d97f9e', step(0.2, -0.9, n.y))
    if (part.material === 'BodyD01') return Math.abs(p.z % 0.04) < 0.003 ? '#cf1a62' : '#f43484'
    return head(part, p, n, '#e0407f', 0.512)
  },
  // Its ribbons fly to a side
  move({ material }, p) {
    const out = Math.abs(p.x) - 0.08
    if (material === 'BodyD01' && p.y < 0.6 && out > 0)
      p.y += Math.sign(-p.x) * out * 0.5 - out * out * 0.5 + (p.z + 0.02) * 0.9
  },
}
