// Grapploct
import { eye, mix, step } from '../paint.mjs'

const [BLUE, NIGHT, YELLOW] = ['#1d5fe6', '#484061', '#f5ee2c']
const MIDDLE = 0.15

export default {
  file: 'pm0853_00_00',
  look: '0.15,0.86,0.1,0.42',
  // A tube that it only shows when it blows ink
  drop: ({ node, material }) => material === 'Body01' && !/BodySkin/.test(node),
  pose: {
    whole: true,
    turn: {
      LArmA: [0, -20, -20],
      LForeArmA: [0, -35, 40],
      LArmB: [0, -20, -38],
      LForeArmB: [0, -30, 20],
      RArmA: [0, 20, 20],
      RForeArmA: [0, 35, -40],
      RArmB: [0, 20, 30],
      RForeArmB: [0, 30, -20],
      ...Object.fromEntries(Array.from({ length: 14 }, (_, n) => [`FeelerB${n + 1}`, [0, 1.5, 6]])),
    },
  },
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x - MIDDLE)
    if (material === 'Body01') return YELLOW
    // Mask of a wrestler: a star around the eyes
    const a = Math.atan2(p.y - 0.868, x - 0.02)
    const edge = 0.078 + 0.022 * Math.abs(((((a * 1.9) % 1) + 1) % 1) * 2 - 1)
    const mask =
      p.z > 0.02 && p.y > 0.78 && Math.hypot((x - 0.02) * 0.78, p.y - 0.868) < edge * 0.72
    const base = mask ? YELLOW : p.y > 0.765 || n.z < -0.05 ? BLUE : NIGHT
    if (!/Eye/.test(material)) return base
    return eye(YELLOW, x, p.y, {
      at: [0.066, 0.884],
      white: [0.034, 0.0215, '#b5e2ee'],
      iris: [0.0125, 0.017, '#2a4fb0', -0.01],
      pupil: [0.006, 0.009, '#10152c', -0.01],
      light: [-0.007, 0.006, 0.0034],
      edge: [0.0035, '#23306e'],
      lid: (u, v) => v > 0.004 + u * 0.42,
    })
  },
}
