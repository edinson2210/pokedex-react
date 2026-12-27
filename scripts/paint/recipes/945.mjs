// Grafaiai
import { eye, line, mix, step } from '../paint.mjs'

const [TEAL, BLACK, OLIVE, WHITE, PURPLE] = ['#50747a', '#3e3c4c', '#bcbd9c', '#f5f5f5', '#5d3bc4']

export default {
  file: 'pm0945_00_00',
  look: '0,0.72,0.5,0.7',
  pose: {
    whole: true,
    turn: {
      left_arm_01: [0, -26, -52],
      left_arm_02: [0, -70, 40],
      right_arm_01: [0, 26, 52],
      right_arm_02: [0, 70, -50],
      tail_01: [24, 0, 0],
      tail_02: [20, 8, 0],
      tail_03: [16, 8, 0],
      tail_05: [-10, 6, 0],
    },
  },
  size: ({ material }) => (/Eye|Body02/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      const face = eye(WHITE, x - (p.y - 0.7) * 0.25, p.y, {
        at: [0.128, 0.7],
        white: [0.062, 0.078, '#93ecbd'],
        edge: [0.016, PURPLE],
      })
      return mix(
        face,
        PURPLE,
        line(
          x,
          p.y,
          [
            [0.06, 0.66],
            [0.032, 0.75],
            [0.055, 0.84],
          ],
          0.01,
          0.002,
        ),
      )
    }
    if (material === 'Body01') return WHITE
    if (material === 'Body03') return OLIVE
    if (material === 'Body04') return WHITE
    if (material === 'Body02') {
      if (x > 0.67) return x > 0.79 && p.y > 0.475 ? '#45c4ea' : '#f5338c'
      if (p.z < 0.13 && p.z > -0.02) return WHITE
      return p.y > 0.31 && p.y < 0.35 && p.z > 0.3 && x > 0.05 ? WHITE : TEAL
    }
    return mix(BLACK, '#2d2b39', step(0, -0.9, n.y))
  },
}
