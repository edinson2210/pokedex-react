// Wattrel
import { eye, mix, oval, step } from '../paint.mjs'

const [BLACK, YELLOW, ORANGE, GREY] = ['#3e424d', '#fbd034', '#f5a13d', '#92a5c6']

export default {
  file: 'pm0940_00_00',
  look: '0,0.82,0.35,0.75',
  // Open wings over the folded ones
  drop: ({ material }) => material === 'BodyInc',
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      return eye(p.z < 0.335 || p.y < 0.79 ? YELLOW : BLACK, p.z, p.y, {
        at: [0.392, 0.864],
        white: [0.07, 0.083],
        iris: [0.034, 0.046, '#17181d', 0.004],
        pupil: [0.012, 0.018, '#8ff2dc', 0.006, 0.002],
        edge: [0.006, '#24262d'],
      })
    }
    if (!/BodySkin/.test(node)) {
      const dark = Math.hypot((p.z + 0.24) / 0.3, (p.y - 0.45) / 0.2) < 1
      return dark ? BLACK : YELLOW
    }
    if (p.y < 0.205) return ORANGE
    if (p.z > 0.475 && p.y > 0.74) return ORANGE
    if (p.y > 0.66 && p.y < 0.83 && p.z > 0.27 && x < 0.17) return YELLOW
    if (p.z < -0.33) return BLACK
    const collar = 0.55 + 0.03 * Math.cos(Math.atan2(p.x, p.z - 0.25) * 2)
    if (p.y > collar || (p.y > 0.45 && p.z < 0)) return BLACK
    return mix(GREY, '#7486a8', step(0, -0.9, n.y))
  },
}
