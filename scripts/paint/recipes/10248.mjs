// Basculegion, female
import { eye, mix, oval, step } from '../paint.mjs'

const [GREEN, INK, SOUL, FIN] = ['#4f8069', '#2f3a38', '#c4e6e2', '#f1f1e4']
const DOTS = [
  [0.92, 0.36],
  [0.84, 0.5],
  [0.76, 0.38],
  [0.68, 0.52],
  [0.6, 0.4],
  [0.52, 0.52],
  [0.48, 0.36],
  [0.66, 0.3],
]

export default {
  file: 'pm0902_12_41',
  look: '0,0.5,1.1,0.5',
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyBDsp') return mix(SOUL, '#8fc4c2', step(0.1, -0.9, n.y))
    if (material === 'BodyA') return '#c4413c'
    if (/Eye/.test(material))
      return eye(INK, p.z, p.y, {
        at: [1.158, 0.532],
        white: [0.03, 0.028, '#fbfbf6'],
        pupil: [0.0085, 0.013, '#20302c', 0.006],
      })
    if (x > 0.225) return FIN
    if (x < 0.035 && (p.y > 0.705 || p.y < 0.2)) return FIN
    const line = 0.6 - Math.max(0, p.z - 0.9) * 0.32
    if (p.y > line + 0.014) return INK
    if (p.y > line) return SOUL
    // The line of its gills
    if (Math.abs(p.z - 0.96 - Math.abs(p.y - 0.42) * 0.3) < 0.011) return SOUL
    let color = mix(GREEN, '#38604d', step(0, -0.9, n.y))
    if (p.z < 0.93)
      for (const [z, y] of DOTS)
        color = mix(color, '#e2f3ee', oval(p.z, p.y, z, y, 0.021, 0.021, 0.002))
    return color
  },
}
