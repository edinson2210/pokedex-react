// Spidops
import { eye, mix, step } from '../paint.mjs'

const [GREEN, GOLD, INK] = ['#639a26', '#cda64c', '#171b28']

export default {
  file: 'pm0918_00_00',
  look: '0,0.9,0.4,0.42',
  // The threads that it holds, loose behind it
  drop: ({ node, material }) => material === 'BodyA01' && !/BodySkin/.test(node),
  pose: {
    turn: {
      left_arm_a_01: [0, -22, 24],
      left_arm_a_02: [0, -26, 40],
      left_arm_b_01: [0, -14, -34],
      left_arm_b_02: [0, -20, 18],
      right_arm_a_01: [0, 22, -24],
      right_arm_a_02: [0, 26, -40],
      right_arm_b_01: [0, 14, 34],
      right_arm_b_02: [0, 20, -18],
      left_leg_01: [0, 0, 18],
      right_leg_01: [0, 0, -18],
    },
  },
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      const closed =
        p.y > 0.909 - (0.04 - x) * 0.25 && Math.hypot((x - 0.04) / 0.042, (p.y - 0.917) / 0.058) < 1
      if (closed) return INK
      return eye(GREEN, x, p.y, {
        at: [0.04, 0.917],
        white: [0.042, 0.058, INK],
        iris: [0.024, 0.02, '#ffffff', -0.002, -0.012],
        pupil: [0.0085, 0.009, INK, -0.004, -0.014],
      })
    }
    if (material === 'Mouth') return GREEN
    if (material === 'BodyB') {
      const joint = x > 0.3 ? step(0.55, 0.56, x) : p.y < 0.55 ? step(0.29, 0.28, p.y) : 0
      return mix(GOLD, GREEN, joint)
    }
    if (material === 'BodyA01')
      return Math.abs(((((p.y * 18) % 1) + 1) % 1) - 0.5) < 0.05 ? '#a7a9a8' : '#eeeeec'
    if (/HeadSkin/.test(node)) {
      if (x > 0.127 && n.x * Math.sign(p.x) > 0.6) return INK
      return p.z > 0.33 && x < 0.1 ? GREEN : GOLD
    }
    return p.y < 0.4 ? GOLD : GREEN
  },
}
