// Copperajah gigamax
import { mix, noise, oval, step } from '../paint.mjs'

const TEAL = '#17655f'
const COPPER = '#e27d2c'

export default {
  file: 'pm0879_81_00',
  size: ({ material }) => (/AVco|BVco00/.test(material) ? 1024 : 512),
  unwrap: ({ material }) => material === 'BodyAVco',
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    const rust =
      noise(p.x * 11 + 4, p.y * 11, p.z * 11) * 0.6 + noise(p.x * 27, p.y * 27, p.z * 27) * 0.4
    if (material === 'Eye')
      return mix(
        mix(COPPER, TEAL, step(0.45, 0.55, rust)),
        '#26383a',
        oval(x, p.y, 0.095, 0.82, 0.026, 0.013, 0.003),
      )
    if (material === 'BodyBVco00' && !/BodySkin/.test(node)) return '#ffd84a'
    if (material === 'Mouth') return '#8a3f3a'
    if (material === 'BodyBVco01')
      return p.z < -0.4 ? '#efe9dc' : mix('#e8f4ea', '#bfd9cd', step(0, -0.8, n.y))
    if (material === 'BodyBVco02') return mix('#e2b19a', '#a9786a', step(0.2, -0.7, n.y))
    if (material === 'BodyBVco00') {
      if (p.z > -0.3) return mix(TEAL, COPPER, step(0.6, 0.64, rust) * step(0.1, -0.1, p.z))
      // Feet: a zigzag of copper and white nails
      if (p.y < 0.33 && p.z < -0.35) {
        const a = Math.atan2(x - 0.12, p.z + 0.48)
        const peak = 0.235 + 0.035 * Math.abs(((((a * 1.6) % 1) + 1) % 1) * 2 - 1)
        return p.y < peak - 0.012 ? '#f2f5ee' : p.y < peak ? COPPER : TEAL
      }
      return mix(TEAL, '#2c8a80', step(-0.2, 1, n.y))
    }
    if (p.y > 0.86) return mix(TEAL, COPPER, step(0.52, 0.56, rust))
    // The front has a lighter patch behind the trunk; copper at the edges and in drawings
    const patch = n.z > 0.6 ? step(0.12, 0.1, x + (rust - 0.5) * 0.1) : 0
    const edge = Math.max(step(0.335, 0.32, p.y + (rust - 0.5) * 0.05), step(0.66, 0.7, rust))
    return mix(mix(TEAL, '#3fc0a6', patch), COPPER, edge * (1 - patch))
  },
  move({ material }, p) {
    // Its trunk went under the ground it stands on
    const trunk = material === 'BodyBVco01' ? p.z > 0.3 : /BVco0[02]/.test(material) && p.z > -0.3
    if (trunk) p.y += 0.2 * Math.max(0, (p.z + 0.35) / 1.02) ** 2
  },
}
