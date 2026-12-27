// Iron Jugulis
import { eye, mix, noise, step } from '../paint.mjs'

const [PINK, BLACK, BLUE, FACE] = ['#ff3dbd', '#3b3638', '#4379ae', '#4c93d6']
/** Fine squares, like a screen */
const grid = (a, b) =>
  Math.min(Math.abs(((((a * 90) % 1) + 1) % 1) - 0.5), Math.abs(((((b * 90) % 1) + 1) % 1) - 0.5)) <
  0.07
    ? 0.35
    : 0

export default {
  file: 'pm0993_00_00',
  look: '0,0.66,0.35,0.5',
  // What its glasses cover
  drop: ({ node, material }) =>
    /glassB|GlassB|FaceSkin/.test(node) || (/ArmC/.test(node) && /CInc|Eye/.test(material)),
  pose: { whole: true, turn: { tail_01: [-10, 0, 0], tail_03: [-10, 0, 0], tail_05: [-10, 0, 0] } },
  paint({ material }, p, n) {
    if (material === 'BodyBPara')
      return mix(PINK, '#ffe3f6', step(0.82, 0.87, noise(p.x * 30, p.y * 30, p.z * 30)))
    if (material === 'BodyBTra') {
      const big = Math.abs(p.x) < 0.1
      const screen = mix(FACE, '#2d5f97', big ? grid(p.z, p.y) : grid(p.x, p.y))
      return big
        ? eye(screen, p.z, p.y, {
            at: [0.372, 0.694],
            white: [0.024, 0.02, '#26242a'],
            pupil: [0.011, 0.008, PINK],
          })
        : eye(screen, Math.abs(p.x), p.y, { at: [0.622, 0.242], white: [0.018, 0.014, '#26242a'] })
    }
    if (material === 'BodyB00') return mix(BLUE, '#315d89', step(0, -0.9, n.y))
    if (material === 'BodyB01') return '#575053'
    return mix(BLACK, '#262326', step(0.2, -0.8, n.y))
  },
  move({ node }, p, n) {
    // The heads of the hands look to the front
    if (!/Arm/.test(node)) return
    const s = Math.sign(p.x)
    const [cos, sin] = [Math.cos(0.8), Math.sin(0.8)]
    const [x, z] = [s * p.x - 0.28, p.z - 0.06]
    p.set(s * (0.25 + x * cos - z * sin), p.y + x * 0.22, 0.06 + x * sin + z * cos)
    n.set(s * (s * n.x * cos - n.z * sin), n.y, s * n.x * sin + n.z * cos)
  },
}
