// Terapagos, terastal form
import { eye, mix, noise, roll, step } from '../paint.mjs'

const [INDIGO, MINT, LEMON, TURQUOISE] = ['#332a86', '#74f0c6', '#eef9a4', '#3fe6d0']
const GEMS = ['#ff7ab6', '#f9e36a', '#7ae7f0', '#b48cf6', '#8df0b0', '#ff9d7a']

export default {
  file: 'pm1024_12_00',
  look: '0,0.4,1.2,0.6',
  // Its feathers are twice, to the front and to the back; and its eyes three times
  drop: ({ node }) => /TailSkin|Eye[AB]Skin/.test(node),
  size: ({ material }) => (/Tra02|BEnv|Eye|BodyA$/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyCInc') return '#fbfff0'
    if (material === 'BodyAInc') return TURQUOISE
    if (material === 'BodyCEnv') {
      if (p.z > -0.95) return TURQUOISE
      return mix(MINT, LEMON, step(-2, -3.5, p.z))
    }
    if (/Tra/.test(material)) {
      // A gem in each cell of its shell
      const turn = Math.atan2(p.x, p.z) / (Math.PI / 5)
      const ring = Math.hypot(p.x, p.z) > 0.66 ? 1 : 0
      const cell = Math.round(turn + ring * 0.5)
      const [u, v] = [turn + ring * 0.5 - cell, Math.hypot(p.x, p.z) - (ring ? 0.83 : 0.5)]
      const gem = Math.abs(u) * 0.55 + Math.abs(v) * 1.5 + noise(p.x * 9, p.y * 9, p.z * 9) * 0.1
      const stone = GEMS[(((cell * 2 + ring * 3) % 6) + 6) % 6]
      const glass = mix(INDIGO, '#5a4fd0', noise(p.x * 5, p.y * 5, p.z * 5))
      return gem < 0.2 ? mix(stone, '#ffffff', gem < 0.1 ? 0.45 : 0) : glass
    }
    if (/Eye/.test(material))
      return eye(INDIGO, x, p.y, {
        at: [0.155, 0.4],
        edge: [0.012, '#1d174f'],
        white: [0.052, 0.078, '#f5a7c8'],
        iris: [0.04, 0.062, '#46dbe6'],
        pupil: [0.015, 0.028, '#ffffff'],
      })
    if (material === 'BodyA') return p.y > 0.5 && x < 0.09 ? TURQUOISE : INDIGO
    return mix(MINT, LEMON, step(0.7, 1.35, p.z + x * 0.25))
  },
  // Long feathers, shorter and up as in its picture
  move({ material }, p, n) {
    if (material !== 'BodyCEnv' || p.z > -1) return
    p.z = -1 + (p.z + 1) * 0.55
    roll(p, n, { from: -1, level: 0.4, radius: 1.5, turn: 0.8 })
  },
}
