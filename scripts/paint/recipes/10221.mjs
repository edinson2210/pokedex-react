// Hatterene gigamax
import { droop, line, mix, oval, step } from '../paint.mjs'

const HAT = '#7b6f97'
const SKY = '#cfe6f7'

export default {
  file: 'pm0858_81_00',
  size: ({ material }) => (material === 'BodyB00' ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyA00') {
      // Hat, and three locks that end in light blue
      const lock = Math.max(step(0.2, 0.28, x), step(0.75, 0.84, p.y))
      return mix(p.y > 0.49 && p.y < 0.56 && x < 0.03 ? '#a86f86' : HAT, SKY, lock)
    }
    if (material === 'BodyB00') {
      const cheek = p.z > 0 ? step(0.34, 0.315, p.y) : 0
      const face = mix('#e4eefb', '#f3a9b8', cheek * 0.75)
      const leaf = Math.max(
        line(
          x,
          p.y,
          [
            [0.046, 0.323],
            [0.042, 0.334],
            [0.031, 0.348],
          ],
          0.0042,
        ),
        line(
          x,
          p.y,
          [
            [0.0625, 0.336],
            [0.055, 0.347],
            [0.039, 0.362],
          ],
          0.003,
        ),
      )
      const window = oval(p.x, p.y, 0, 0.332, 0.0135, 0.0235)
      return mix(face, '#3c3450', p.z > 0.05 ? Math.max(leaf, window) : 0)
    }
    if (material === 'Eye')
      return mix('#f5b7c8', '#6d4f7a', oval(x, p.y, 0.0052, 0.3605, 0.0022, 0.003, 0.0006))
    if (material === 'Mouth') return '#f7d5dd'
    if (material === 'BodyB01') return '#fdf3f6'
    // The dress: pink outside, white inside, and dark feet with white edges
    if (/BodySkin/.test(node))
      return p.y > 0.245 ? '#a86f86' : mix('#f4b9c4', '#fbe9ec', step(0.17, 0.05, p.y))
    return mix('#fdf8f6', mix('#5d5170', '#efe9f2', step(-0.2, 0.7, n.y)), step(0.06, 0.035, p.y))
  },
  move({ material }, p, n) {
    if (material !== 'BodyA00') return
    if (Math.abs(p.x) > 0.045 && p.y > 0.55)
      droop(p, n, { from: 0.045, level: 0.585, radius: 0.17, back: 0.25 })
    else if (p.y > 0.63) {
      // The third one goes over and falls at its back
      const far = p.y - 0.63
      const slope = -0.03 - far * 0.4
      const thick = p.z - slope
      const angle = far / 0.14
      p.y = 0.63 + Math.sin(angle) * (0.14 + thick)
      p.z = -0.17 + Math.cos(angle) * (0.14 + thick)
    }
  },
}
