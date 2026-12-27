// Ultra Necrozma
import { mix, step } from '../paint.mjs'

const [LIGHT, GLOW, GOLD, DEEP] = ['#fffef2', '#f4eba6', '#eec53e', '#b98a1c']

export default {
  file: 'pm0800_14_00',
  look: '0,0.8,0.4,0.4',
  drop: ({ node }) => /Core/.test(node),
  size: () => 512,
  paint({ node, material }, p, n) {
    if (/Eye/.test(node) && material === 'BodyC') return p.y > 0.805 ? '#46c8f0' : '#f0569c'
    if (/B0[12]/.test(material)) return mix(GOLD, DEEP, step(0.5, -0.8, n.y * 0.7 + n.z * 0.5))
    if (/Vco00/.test(material)) return p.x > 0 ? '#7ae0d0' : '#f48ab8'
    if (/Wing/.test(node)) return mix(GLOW, LIGHT, step(0.2, 0.55, Math.abs(p.x)))
    return mix(LIGHT, GLOW, step(0.1, -0.9, n.y) * 0.8)
  },
}
