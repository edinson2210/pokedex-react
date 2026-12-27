// Charcadet
import { eye, mix, oval, step } from '../paint.mjs'

const [COAL, RED, ORANGE, WINE] = ['#3b3634', '#ef2f1e', '#f7a024', '#8f2a2a']

export default {
  file: 'pm0935_00_00',
  look: '0,0.58,0.1,0.55',
  // A second layer of the same eyes, only for their light
  drop: ({ material }) => /Eye01/.test(material),
  glow: ({ material }) => /Dsp/.test(material),
  pose: {
    turn: {
      left_arm_01: [0, -14, -42],
      right_arm_01: [0, 14, 42],
      left_arm_02: [0, -30, 0],
      right_arm_02: [0, 30, 0],
    },
  },
  size: ({ material }) => (/Body0[02]|Eye/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      return eye(COAL, x, p.y, {
        at: [0.1, 0.512],
        white: [0.031, 0.042],
        iris: [0.022, 0.033, RED],
        pupil: [0.011, 0.019, '#ffd63c', -0.003],
      })
    }
    if (material === 'BodyDsp00')
      return mix(mix(RED, '#c04ad0', step(0.9, 0.95, p.y)), '#4f7be6', step(0.94, 0.99, p.y))
    if (material === 'BodyDsp02') return mix('#ff8a1e', '#ffb52e', step(-0.05, -0.25, p.z))
    if (/Dsp/.test(material)) return RED
    if (material === 'Body01') return p.y < 0.1 && p.y > 0.075 ? WINE : RED
    if (material === 'Body02') {
      const socket =
        p.z > 0.15
          ? Math.max(
              oval(x, p.y, 0.075, 0.655, 0.018, 0.022, 0.003),
              oval(x, p.y, 0.028, 0.56, 0.012, 0.018, 0.003),
            )
          : 0
      const rim = p.y > 0.42 ? step(0.06, 0.05, p.z - (p.y > 0.6 ? 0.03 : -0.02)) : 0
      return mix(mix(COAL, WINE, rim), '#120f10', socket)
    }
    // Under the mask: orange edge, red behind
    if (p.y > 0.4)
      return p.z > -0.035 + 0.02 * Math.sin(Math.atan2(p.x, p.y - 0.6) * 9) ? ORANGE : RED
    return x < 0.04 && p.z > 0.02 ? ORANGE : RED
  },
}
