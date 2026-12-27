// Iron Hands
import { mix, noise, oval, step } from '../paint.mjs'

const [SILVER, YELLOW, NAVY, DARK] = ['#dfe0e5', '#ffdb1c', '#2d3b70', '#443a39']

export default {
  file: 'pm0992_00_00',
  look: '0,0.62,0.15,0.6',
  drop: ({ node }) => /GlassB|EyeSkin/.test(node),
  size: ({ material }) => (/A00|Para/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    if (material === 'BodyATra')
      return mix(
        '#2b2423',
        '#ffc928',
        oval(Math.abs(p.x), p.y - Math.abs(p.x) * 0.25, 0.034, 0.7, 0.012, 0.009, 0.001),
      )
    if (material === 'BodyBPara')
      return mix(
        mix(YELLOW, '#e9b90c', step(0.1, -0.9, n.y)),
        '#fff9d8',
        step(0.84, 0.88, noise(p.x * 26, p.y * 26, p.z * 26)),
      )
    if (material === 'BodyA01') return NAVY
    if (/BodyB0/.test(material)) return DARK
    return mix(SILVER, '#a9abb5', step(0.1, -0.9, n.y))
  },
  move({ node }, p, n) {
    // Its hands turn to show the palms
    if (!/hand/.test(node)) return
    const s = Math.sign(p.x)
    const [x, z] = [p.x - s * 0.57, p.z]
    p.set(s * 0.6 - s * z, p.y - 0.05, s * x + 0.2)
    n.set(-s * n.z, n.y, s * n.x)
  },
}
