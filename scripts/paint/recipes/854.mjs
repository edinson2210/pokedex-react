// Sinistea
import { eye, mix, oval, step } from '../paint.mjs'

const [TEAL, LIGHT, PURPLE] = ['#3fa89f', '#a9e2de', '#a14fc0']
const MIDDLE = 0.195

export default {
  file: 'pm0854_11_00',
  look: '0.17,0.45,0.1,0.6',
  // The ghosts that come out of the tea to attack
  drop: ({ node, material }) =>
    /Top[CDE]/.test(node) || (material === 'BodyC' && !/Top/.test(node)),
  size: ({ material }) => (/Eye|AEnv$/.test(material) ? 1024 : 512),
  paint({ node, material }, p) {
    const x = Math.abs(p.x - MIDDLE)
    if (material === 'BodyA') return PURPLE
    if (material === 'BodyB00') return PURPLE
    if (/BodyB0/.test(material)) return '#e6a25a'
    if (material === 'BodyC')
      return mix(PURPLE, '#e6a25a', oval(p.x, p.y, 0.36, 0.53, 0.012, 0.03, 0.006))
    if (material === 'BodyAEnvVco') {
      if (/BodySkin/.test(node)) return p.y > 0.55 ? '#f3d77a' : '#f7f7f5'
      return p.y < 0.312 ? '#f3d77a' : '#f7f7f5'
    }
    const a = Math.atan2(p.x - MIDDLE, p.z)
    const scallop = 0.545 - 0.02 * Math.abs(Math.sin(a * 5))
    const cup = mix(
      LIGHT,
      TEAL,
      Math.max(
        step(scallop - 0.002, scallop + 0.002, p.y),
        step(0.372, 0.369, p.y) * step(0.36, 0.363, p.y),
      ),
    )
    if (material === 'Mouth')
      return mix(
        mix(cup, TEAL, oval(p.x, p.y, MIDDLE, 0.427, 0.026, 0.0115, 0.002)),
        '#ffffff',
        oval(p.x, p.y, MIDDLE, 0.427, 0.021, 0.007, 0.002),
      )
    if (material !== 'Eye') return cup
    const face = eye(cup, x, p.y, {
      at: [0.075, 0.488],
      white: [0.024, 0.037],
      iris: [0.013, 0.023, TEAL, -0.002],
      pupil: [0.008, 0.017, '#ffffff', -0.002],
      edge: [0.005, TEAL],
    })
    return face
  },
  move({ material, node }, p, n) {
    // The tail that makes the handle comes straight
    if (material !== 'BodyA' || /Skin/.test(node) === false) return
    const s = Math.min(1, Math.max(0, (0.0 - p.x) / 0.42))
    const a = 0.7 + s * 4.3
    const r = 0.095 + (p.y - 0.503)
    const [cos, sin] = [Math.cos(a), Math.sin(a)]
    p.set(-0.09 + cos * r, 0.445 + sin * r, p.z)
    n.set(n.y * cos + n.x * sin, n.y * sin - n.x * cos, n.z)
  },
}
