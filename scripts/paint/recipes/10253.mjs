// Wooper of Paldea
import { eye, line, mix, oval, step } from '../paint.mjs'

const [SKIN, SHADE, MARK] = ['#77665f', '#5b4c47', '#3a2b29']

export default {
  file: 'pm0194_01_00',
  look: '0,0.72,0.4,0.6',
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyTattu02') return mix('#e2d3e6', '#c3b0cb', step(0, -0.9, n.y))
    const skin = mix(SKIN, SHADE, step(0, -1, n.y))
    if (/Eye/.test(material) && p.z > 0) {
      return eye(skin, x, p.y, {
        at: [0.165, 0.845],
        white: [0.03, 0.034, '#17141a'],
        pupil: [0.0125, 0.014, '#ffffff'],
      })
    }
    if (/Mouth/.test(material)) {
      const [y, inside] = [p.y - 0.655, oval(x, p.y, 0, 0.655, 0.172, 0.098, 0.003)]
      const edge = oval(x, p.y, 0, 0.655, 0.178, 0.104, 0.003)
      const tongue = oval(x, y, 0, -0.05, 0.158, 0.082, 0.003)
      return mix(mix(skin, '#4c2426', edge), mix('#8d3034', '#e8777a', tongue), inside)
    }
    if (material === 'BodyTattu01' && p.z > 0.12 && p.y > 0.13) {
      const ribs = [
        [0.335, 0.055],
        [0.265, 0.068],
        [0.19, 0.08],
      ]
      const mark = Math.max(
        line(
          x,
          p.y,
          [
            [0, 0.38],
            [0, 0.15],
          ],
          0.019,
          0.002,
        ),
        ...ribs.map(([y, wide]) =>
          line(
            x,
            p.y,
            [
              [0, y],
              [wide, y + 0.004],
            ],
            0.0165,
            0.002,
          ),
        ),
      )
      return mix(skin, MARK, mark)
    }
    return skin
  },
}
