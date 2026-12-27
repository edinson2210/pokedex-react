// Greavard
import { mix, oval, step } from '../paint.mjs'

const [GREY, WHITE, RED] = ['#b3c3d3', '#f7f8fa', '#8a2730']

export default {
  file: 'pm0971_00_00',
  look: '0,0.45,0.4,0.75',
  glow: ({ material }) => material === 'BodyDisp',
  pose: { whole: true, turn: { tail_01: [42, 0, 0], tail_03: [24, 0, 0], tail_05: [-20, 0, 0] } },
  size: ({ node }) => (/Head|Hair|BodyBSkin/.test(node) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyDisp') return mix('#ffd37c', '#b690d8', step(0.89, 0.94, p.y))
    if (/Tongue/.test(node)) return mix('#ea7f84', RED, step(0.33, 0.29, p.y))
    if (/Tail/.test(node)) return mix(GREY, WHITE, step(-0.42, -0.5, p.z))
    if (/HairSkin/.test(node)) {
      if (p.y > 0.806) return '#24242a'
      if (p.y > 0.69) return mix(GREY, WHITE, step(0.69, 0.74, p.y))
      return mix(WHITE, GREY, step(0.3, 0.39, p.y))
    }
    if (/BodyBSkin/.test(node)) return mix(WHITE, GREY, step(0.27, 0.35, p.y))
    if (/HeadSkin/.test(node)) {
      const nose = p.z > 0.44 && p.y > 0.48 ? oval(p.x, p.y, 0, 0.553, 0.048, 0.03, 0.004) : 0
      if (nose > 0.01) return mix(GREY, '#33343a', nose)
      const inside = p.y > 0.43 ? n.y < -0.35 && p.y < 0.52 : n.y > 0.25 && p.y > 0.24 && x < 0.21
      if (inside) return RED
      const dots =
        p.z > 0.4 &&
        p.y > 0.44 &&
        [
          [0.06, 0.505],
          [0.085, 0.49],
          [0.08, 0.52],
        ].some(([u, v]) => Math.hypot(x - u, p.y - v) < 0.0055)
      return dots ? '#5b6470' : GREY
    }
    return GREY
  },
}
