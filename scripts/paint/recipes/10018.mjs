// Meloetta, pirouette form
import { eye, mix, oval, step } from '../paint.mjs'

const [HAIR, LINE, BROWN, WHITE] = ['#f98d63', '#8d4a3a', '#6d5f5a', '#fbfafa']

export default {
  file: 'pm0648_12_00',
  look: '-0.02,0.65,0.1,0.45',
  size: ({ material }) => (/Eye|Body00|Vco00/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyVco01') return WHITE
    if (material === 'BodyVco00') {
      const row = (p.y + p.x * 0.08) / 0.031
      return Math.abs(row - Math.round(row)) < 0.055 && Math.abs(n.y) < 0.75
        ? LINE
        : mix(HAIR, '#dd6f47', step(0.1, -0.9, n.y))
    }
    const brown = mix(BROWN, '#514642', step(0.1, -0.9, n.y))
    if (material === 'Body01') return p.y > 0.365 && p.y < 0.415 && x < 0.06 ? HAIR : brown
    const face = p.z > 0.035 - Math.max(0, p.y - 0.6) ? WHITE : brown
    if (/Eye/.test(material))
      return eye(face, x, p.y, {
        at: [0.056, 0.553],
        edge: [0.003, '#3a2c2c'],
        white: [0.021, 0.029],
        iris: [0.0165, 0.025, '#e0344a', -0.002],
        pupil: [0.007, 0.012, '#7c1424', -0.002],
        light: [-0.005, 0.011, 0.005],
        lid: (u, v) => v > 0.015 + u * 0.5,
      })
    if (material === 'Mouth')
      return Math.abs(p.y - 0.5 - x * x * 8) < 0.0018 && x < 0.017 ? '#8d4a4a' : WHITE
    if (p.y > 0.665 || (p.x < -0.085 && p.y > 0.615)) return brown
    if (oval(x, p.y, 0, 0.623, 0.017, 0.025, 0.001) > 0.5 && p.z > 0.1) return '#f4713c'
    return face
  },
}
