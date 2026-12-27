// Urshifu, rapid strike style
import { eye, hang, mix, oval, step } from '../paint.mjs'

const [GREY, SHADE, INK, WHITE, GOLD] = ['#6a6c71', '#4b4d52', '#29312d', '#f7f7f6', '#f3c92f']

export default {
  file: 'pm0892_12_00',
  look: '0,0.85,0.1,0.3',
  drop: ({ node }) => /ClenchTeeth/.test(node),
  size: ({ material }) => (/A00|Eye|BodyB$/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Teeth/.test(node)) return WHITE
    if (/Hair/.test(node)) return p.z < 0.03 ? WHITE : INK
    if (material === 'BodyBVco') return p.y < 0.1 ? GOLD : WHITE
    if (material === 'BodyB') {
      if (x > 0.33 || (p.y < 0.06 && p.z > 0.1)) return WHITE
      const collar = p.y > 0.66 && (p.z > 0.02 || p.y > 0.76)
      return collar ? WHITE : mix(INK, '#171c19', step(0, -0.9, n.y))
    }
    if (/Eye/.test(material))
      return eye(INK, x, p.y, {
        at: [0.034, 0.826],
        white: [0.0125, 0.0085, '#f6e36a'],
        pupil: [0.0035, 0.0045, '#1b1b1b', -0.002],
      })
    if (material === 'BodyA01') return '#33201f'
    if (p.y < 0.05 || x > 0.445) return GOLD
    if (p.y > 0.76 && x < 0.13) {
      if (p.y > 0.872 && (x > 0.035 || p.y > 0.93)) return INK
      if (p.z > 0.145 && p.y < 0.822) return GOLD
    }
    return mix(GREY, SHADE, step(0, -0.9, n.y))
  },
  move({ node }, p, n) {
    // The band of its head falls on its back
    if (/Hair/.test(node) && p.z < -0.03) p.y -= (-0.03 - p.z) * 0.95
    if (Math.abs(p.x) > 0.2 && p.y > 0.36)
      hang(p, n, { from: 0.2, level: 0.62, radius: 0.3, turn: 0.3 })
  },
}
