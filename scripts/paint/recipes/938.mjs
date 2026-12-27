// Tadbulb
import { eye, line, mix, oval, step } from '../paint.mjs'

const [YELLOW, BROWN, ORANGE] = ['#ffe91c', '#72665f', '#ea9338']

export default {
  file: 'pm0938_00_00',
  look: '0,0.68,0.1,0.6',
  pose: { turn: { tail_01: [26, 0, -14], tail_02: [12, 0, -10] } },
  size: () => 1024,
  paint({ node, material }, p) {
    const x = Math.abs(p.x)
    if (!/BodySkin/.test(node)) return p.y < 0.13 + x * 0.55 ? '#f5ab48' : BROWN
    const a = Math.abs(Math.atan2(p.x, p.z))
    const edge = 0.765 - 0.02 * Math.cos(x * 24) * step(0.16, 0.1, x) - step(0.75, 1.5, a) * 0.2
    let color = p.y < edge ? (p.y < 0.492 ? ORANGE : BROWN) : YELLOW
    if (p.y > edge)
      color = mix(
        color,
        '#ffffff',
        step(0.083, 0.077, Math.hypot(x - 0.15, p.y - 0.89, p.z - 0.13)),
      )
    if (material === 'Eye')
      return eye(color, x, p.y, {
        at: [0.068, 0.697],
        white: [0.0125, 0.028],
        edge: [0.004, ORANGE],
      })
    if (material === 'Mouth') {
      color = mix(
        color,
        ORANGE,
        line(
          x,
          p.y,
          [
            [0, 0.601],
            [0.05, 0.606],
            [0.1, 0.62],
            [0.13, 0.634],
          ],
          0.0036,
          0.001,
        ),
      )
      return mix(color, '#f7e02a', oval(x, p.y, 0.142, 0.641, 0.021, 0.021, 0.002))
    }
    return color
  },
}
