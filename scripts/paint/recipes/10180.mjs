// Stunfisk, Galar form
import { eye, line, mix, noise, oval, step } from '../paint.mjs'

const IRON = '#5f695b'
const BROWN = '#8d7c71'

export default {
  file: 'pm0618_00_31',
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (/BodyB0[23]/.test(material)) {
      // The bait: lips painted like a ball that somebody lost
      return mix(
        p.z > 0.93 ? '#f4f1ee' : '#e0503a',
        '#2c2a2c',
        line(
          p.z,
          0,
          [
            [0.93, -1],
            [0.93, 1],
          ],
          0.025,
          0.006,
        ),
      )
    }
    if (material === 'BodyA02') return '#3a3f3a'
    if (material === 'BodyA01') {
      const inside = step(0.35, 0.6, p.y) * 0.4
      const ray =
        x > 1.7
          ? line(
              (((Math.atan2(p.z - 0.5, x - 1.2) * 4) % 1) + 1) % 1,
              0,
              [
                [0.5, -1],
                [0.5, 1],
              ],
              0.08,
              0.03,
            ) * 0.5
          : 0
      return mix(mix(IRON, '#7b8674', inside), '#3f463d', ray)
    }
    const leaf = oval(p.x + Math.sin(p.z * 9) * 0.07, p.z, 0.45, -0.9, 0.42, 0.22, 0.02)
    const other = oval(p.x + Math.sin(p.z * 9) * 0.07, p.z, -0.35, -0.15, 0.4, 0.24, 0.02)
    const near = oval(p.x + Math.sin(p.z * 9) * 0.06, p.z, 0.75, 0.45, 0.34, 0.24, 0.02)
    const last = oval(p.x + Math.sin(p.z * 9) * 0.06, p.z, -0.72, 0.62, 0.36, 0.22, 0.02)
    const color = mix(
      mix(BROWN, '#77675e', noise(p.x * 3, 1, p.z * 3) * 0.5),
      '#b3e052',
      Math.max(leaf, other, near, last),
    )
    if (material !== 'Eye') return color
    return eye(color, x, p.z, {
      at: [0.68, 0.9],
      white: [0.21, 0.15],
      pupil: [0.045, 0.045, '#17161a', -0.05, 0.02],
      edge: [0.022, '#26241f'],
    })
  },
}
