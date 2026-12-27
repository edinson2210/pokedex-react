// Rellor
import { eye, line, mix, oval, step } from '../paint.mjs'

const [SHELL, CREAM, INK, PINK] = ['#8b8572', '#f1e3a4', '#3a3628', '#f06cb8']
const random = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1

export default {
  file: 'pm0953_00_00',
  look: '0,0.32,0.1,0.42',
  drop: ({ node }) => /EyebrowB/.test(node),
  size: () => 1024,
  unwrap: ({ material }) => material === 'BodyB',
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyB') {
      // Mud with strokes of paint
      const [u, v] = [(Math.atan2(p.x, p.z) / Math.PI + 1) * 3.5, p.y / 0.105]
      const [i, j] = [Math.floor(u), Math.floor(v)]
      const pick = random(i * 7 + j * 13 + 3)
      const tilt = (random(i * 3 + j * 5) - 0.5) * 1.1
      const stroke =
        pick > 0.3 && j > 0 && j < 4
          ? line(
              u - i,
              v - j,
              [
                [0.24, 0.5 - tilt * 0.3],
                [0.5, 0.5],
                [0.76, 0.5 + tilt * 0.3],
              ],
              0.095,
              0.02,
            )
          : 0
      return mix(
        mix('#b08c4b', '#8d6c35', step(0.3, 0, p.y)),
        pick > 0.62 ? '#e4dfd4' : '#f9a51f',
        stroke,
      )
    }
    if (material === 'BodyA01') return INK
    if (material === 'Mouth') return PINK
    if (/Eye/.test(material))
      return eye(PINK, x, p.y, {
        at: [0.045, 0.811],
        white: [0.013, 0.0135],
        pupil: [0.0045, 0.0065, '#1b1a1c', -0.003],
        edge: [0.002, INK],
      })
    if (p.z > 0.045 && x < 0.022 && p.y > 0.77 && p.y < 0.84) return PINK
    if (x < 0.105 && p.z > 0.005 && p.y < 0.8 && p.y > 0.592 && n.z > 0.35) {
      const inside = Math.max(
        oval(x, p.y, 0.03, 0.745, 0.075, 0.05, 0.003),
        oval(x, p.y, 0.02, 0.69, 0.06, 0.045, 0.003),
        oval(x, p.y, 0, 0.64, 0.04, 0.036, 0.003),
      )
      return mix(SHELL, CREAM, inside)
    }
    return p.y > 0.862 && p.z > 0.0 ? '#6f6a59' : mix(SHELL, '#6c6757', step(0, -0.9, n.y))
  },
  move({ material }, p) {
    // It pushes the ball with its back to it: the file keeps one over the other
    if (material === 'BodyB') p.z -= 0.31
    else p.y -= 0.462
  },
}
