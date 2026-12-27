// Dipplin
import { eye, mix, step } from '../paint.mjs'

const [CANDY, APPLE, GREEN] = ['#f4432c', '#cf2418', '#96cc50']

export default {
  file: 'pm1011_00_00',
  look: '0,0.28,0.3,0.48',
  drop: ({ node, material }) => /Hole/.test(node) || material === 'BodyTra',
  paint({ node, material }, p, n) {
    if (/Eye/.test(material)) {
      return eye('#fdf191', Math.abs(p.x), p.y, {
        at: [0.0315, 0.592],
        white: [0.0085, 0.0125, '#1f1c18'],
        light: [0.0015, 0.0025, 0.0035],
      })
    }
    if (/HeadSkin/.test(node))
      return p.y > 0.55 && Math.abs(p.x) > 0.014
        ? '#e9da6c'
        : mix(GREEN, '#6fa83a', step(0.65, 0.5, p.y))
    if (/Wing/.test(node)) return '#2f8a3e'
    if (/Tail/.test(node)) return n.y > -0.05 ? '#86b84c' : '#e6dca6'
    if (/Candy/.test(node)) return mix(CANDY, '#ff7a5e', step(0.75, 1, n.y) * 0.5)
    if (p.y < 0.065) return CANDY
    return Math.abs(((((p.y * 9) % 1) + 1) % 1) - 0.5) < 0.2 ? '#e0372a' : APPLE
  },
  move({ node }, p, n) {
    // It lives inside: the head comes out of the top, and the tail of one side
    if (/Head/.test(node)) p.y -= 0.247
    if (!/Tail|Wing/.test(node)) return
    const [cos, sin] = [Math.cos(1.1), Math.sin(1.1)]
    const [x, z] = [p.x, p.z - 0.02]
    p.set(x * cos + z * sin, p.y + Math.max(0, -z - 0.15) * 0.25, 0.17 + z * cos - x * sin)
    n.set(n.x * cos + n.z * sin, n.y, n.z * cos - n.x * sin)
  },
}
