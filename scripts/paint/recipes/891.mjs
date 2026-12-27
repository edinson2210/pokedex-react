// Kubfu
import { eye, line, mix, oval, step } from '../paint.mjs'

const [GREY, WHITE, BLACK] = ['#c6bdb5', '#fbfafa', '#2b2d32']

export default {
  file: 'pm0891_00_00',
  look: '0,0.68,0.2,0.55',
  pose: {
    turn: {
      LArm: [0, -24, -46],
      RArm: [0, 24, 46],
      LForeArm: [-50, -20, 0],
      RForeArm: [-50, 20, 0],
    },
  },
  size: () => 1024,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    const fur = mix(GREY, '#a79d96', step(0.1, -0.9, n.y))
    if (material === 'Eye') {
      if (p.y > 0.672 && x < 0.05) return WHITE
      return eye(fur, x, p.y, {
        at: [0.07, 0.645],
        white: [0.0235, 0.036, BLACK],
        iris: [0.0135, 0.0155, '#8b8e96', -0.002, -0.012],
        light: [-0.004, 0.006, 0.0065],
      })
    }
    if (material === 'Mouth') {
      const muzzle = mix(fur, '#f1e29c', oval(x, p.y, 0, 0.59, 0.043, 0.053, 0.003))
      const frown = Math.max(
        line(
          x,
          p.y,
          [
            [0, 0.61],
            [0, 0.592],
          ],
          0.0022,
          0.0008,
        ),
        line(
          x,
          p.y,
          [
            [0, 0.592],
            [0.012, 0.586],
            [0.018, 0.565],
          ],
          0.0024,
          0.0008,
        ),
      )
      return mix(muzzle, BLACK, frown)
    }
    if (material === 'BodyA00' || material === 'BodyBVco') return BLACK
    if (material === 'BodyA01') return p.z < 0.06 && p.y > 0.6 ? WHITE : p.y > 0.44 ? BLACK : WHITE
    if (!/BodySkin/.test(node)) return WHITE
    const tuft =
      p.y < 0.52 && p.z > 0.19
        ? oval(
            x,
            p.y,
            0,
            0.49,
            0.036 - Math.abs(((((x * 55) % 1) + 1) % 1) - 0.5) * 0.01,
            0.06,
            0.003,
          )
        : 0
    return mix(fur, WHITE, tuft)
  },
}
