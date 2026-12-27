// Basculin with a white stripe
import { eye, mix, oval, step } from '../paint.mjs'

const [GREEN, NAVY, SKY, FIN] = ['#47832a', '#2b3a48', '#a9e4e6', '#f6f7f3']
/** Heights of its back and of its stripe, by how far to the front */
const back = (z) => 0.8 - (z < 0.25 ? 0.95 * (0.25 - z) ** 1.6 : 1.6 * (z - 0.25) ** 2)
const stripe = (z) => (z > 0.4 ? 0.665 - (z - 0.4) * 0.55 : z > 0 ? 0.665 : 0.665 + 0.5 * z)

export default {
  file: 'pm0550_13_41',
  look: '0,0.5,0.4,0.55',
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Body') return p.z > 0.3 ? '#e2726c' : '#8d2f34'
    if (x > 0.215) return FIN
    if (x < 0.035 && p.z < 0.36 && p.z > -0.36 && p.y > back(p.z) + 0.012) return FIN
    if (x < 0.035 && p.z < 0.02 && p.z > -0.3 && p.y < 0.185 + Math.max(0, -0.05 - p.z) * 0.5)
      return FIN
    if (
      p.z > 0.47 &&
      x < 0.17 &&
      p.y < 0.495 - (0.66 - p.z) * 0.33 &&
      p.y > 0.29 + (0.64 - p.z) * 0.45
    )
      return FIN
    if (p.z < -0.37) return p.y > 0.5 ? NAVY : GREEN
    let color = mix(GREEN, '#37691f', step(0, -0.9, n.y))
    const over = p.y - stripe(p.z)
    if (over > 0.022) return NAVY
    if (over > 0) return SKY
    for (const z of [-0.03, -0.17])
      color = mix(color, NAVY, oval(p.z, p.y, z, 0.47, 0.034, 0.075, 0.003))
    if (Math.abs(p.z - 0.245) < 0.004 && p.y < 0.66) return '#24421a'
    return eye(color, p.z, p.y, {
      at: [0.43, 0.575],
      edge: [0.005, '#24421a'],
      white: [0.047, 0.062, '#e9f7f4'],
      iris: [0.024, 0.033, '#4d9a93'],
      pupil: [0.013, 0.02, '#e9f7f4'],
      light: [0, 0, 0.0001],
    })
  },
}
