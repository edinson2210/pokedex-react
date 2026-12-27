// Kingler gigamax
import { line, mix, noise, oval, step } from '../paint.mjs'

const ORANGE = '#e2742f'
const SHELL = '#f3dcb8'

export default {
  file: 'pm0099_81_00',
  glow: ({ material }) => material === 'Eye',
  size: ({ material }) => (/BodyB|BodyA00/.test(material) ? 1024 : 512),
  pose: {
    turn: {
      LArm: [0, -18, 38],
      LForeArm: [0, -10, 42],
      RArm: [0, 18, -34],
      RForeArm: [0, 10, -48],
    },
    scale: { LHand: 1.75, RHand: 1.15 },
  },
  paint({ material }, p) {
    const x = Math.abs(p.x)
    if (material === 'Eye')
      return mix('#ff2f86', '#ffd0e4', oval(x, p.y, 0.078, 0.795, 0.012, 0.012, 0.006))
    if (material === 'BodyCVco') {
      // Foam, with shade between the bubbles
      const bubble = noise(p.x * 12, p.y * 12, p.z * 12)
      return mix('#cfd2de', '#ffffff', bubble * 0.7 + (1 - step(0.2, 0.8, p.y)) * 0.5)
    }
    if (material === 'BodyA00') return mix(ORANGE, '#8a3b17', step(0.86, 1, p.y))
    if (material === 'BodyAVco') return SHELL
    if (material === 'BodyA01' && p.y < 0.65) return mix(ORANGE, SHELL, step(0.17, 0.2, p.y))
    if (material === 'BodyB' && x > 1.28) {
      const lips =
        p.x > 0
          ? line(
              x,
              p.y,
              [
                [1.3, 0.66],
                [1.5, 0.665],
                [1.66, 0.6],
                [1.76, 0.6],
              ],
              0.03,
              0.006,
            )
          : line(
              x,
              p.y,
              [
                [1.48, 0.7],
                [1.6, 0.7],
                [1.72, 0.67],
              ],
              0.022,
              0.006,
            )
      return mix(mix(ORANGE, '#c2551d', step(0.78, 0.95, p.y)), '#fff1e2', lips)
    }
    return mix(SHELL, '#e9b98a', step(0.7, 0.75, p.y) * 0.6)
  },
}
