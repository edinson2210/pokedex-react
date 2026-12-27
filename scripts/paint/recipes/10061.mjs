// Floette with the eternal flower
import { eye, mix, oval, step } from '../paint.mjs'

const [WHITE, BLUE, RED, INK] = ['#fcfcfc', '#2f5fc0', '#e01c3a', '#56595f']
/** Where it holds its flower, and where the flower looks to */
const HAND = [0.125, 0.845, -0.05]
const UP = [-0.3, 0.86, -0.41]

export default {
  file: 'pm0670_16_00',
  look: '0,0.9,0,0.2',
  size: ({ material }) => (/A01|Eye/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyBVco') return RED
    if (material === 'BodyB') return mix(INK, '#3b3d42', step(0, -0.9, n.y))
    if (material === 'BodyA02') return WHITE
    if (material === 'BodyA00')
      return p.y > 0.822 ? WHITE : mix(BLUE, '#23499a', step(0, -0.9, n.y))
    if (material === 'Mouth')
      return oval(x, p.y, 0, 0.871, 0.007, 0.006, 0.001) > 0.5 ? '#d9524a' : WHITE
    if (x > 0.054 && p.y < 0.945) return RED
    if (p.y > 0.95 && p.z > -0.05 && x > 0.012) return BLUE
    return eye(WHITE, x, p.y, {
      at: [0.0245, 0.896],
      white: [0.0125, 0.0175, '#33353b'],
      light: [-0.003, 0.008, 0.0036],
    })
  },
  // The file has the flower apart, on the ground
  move({ node }, p, n) {
    if (!/Flower/.test(node)) return
    const [x, y, z] = [p.x, p.y - 0.12, p.z + 0.077]
    const long = Math.hypot(...UP)
    const [a, b, c] = UP.map((one) => one / long)
    // The shortest turn that takes its stem to UP
    const turn = (u, v, w) => {
      const k = 1 / (1 + b)
      return [
        (1 - a * a * k) * u + a * v - a * c * k * w,
        -a * u + b * v - c * w,
        -a * c * k * u + c * v + (1 - c * c * k) * w,
      ]
    }
    const [u, v, w] = turn(x, y, z)
    p.set(HAND[0] + u, HAND[1] + v, HAND[2] + w)
    n.set(...turn(n.x, n.y, n.z))
  },
}
