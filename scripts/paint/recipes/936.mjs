// Armarouge
import { eye, line, mix, oval, step } from '../paint.mjs'

const [COAL, RED, WINE, GOLD] = ['#3a3230', '#ec2016', '#7f2124', '#fbe628']

export default {
  file: 'pm0936_00_00',
  look: '0,0.8,0.05,0.4',
  // The cannon that the armour of its shoulders makes, already built in front of it
  cut: ({ material }, p) =>
    material === 'BodyB' &&
    ((Math.abs(p.x) < 0.16 && p.z > 0.074) || (Math.abs(p.x) < 0.098 && p.z > 0.02)),
  glow: ({ material }) => /Dsp/.test(material),
  size: ({ material }) => (/BodyA0|BodyB/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      return eye(COAL, x, p.y, {
        at: [0.035, 0.73],
        white: [0.012, 0.014],
        iris: [0.008, 0.011, RED],
        pupil: [0.004, 0.006, '#ffd63c'],
      })
    }
    if (material === 'BodyADsp00') return mix('#f3264a', '#ff9d2c', step(-0.12, -0.26, p.z))
    if (material === 'BodyADsp01') return '#ffcf32'
    if (material === 'BodyB') return mix(GOLD, '#d9b915', step(0.1, -0.9, n.y))
    if (material === 'BodyA01') {
      const mark =
        p.z > 0
          ? Math.max(
              line(
                x,
                p.y,
                [
                  [0, 0.645],
                  [0.04, 0.665],
                  [0.075, 0.69],
                ],
                0.0085,
                0.001,
              ),
              line(
                x,
                p.y,
                [
                  [0, 0.605],
                  [0.03, 0.618],
                ],
                0.007,
                0.001,
              ),
              line(
                x,
                p.y,
                [
                  [0.035, 0.57],
                  [0.03, 0.51],
                ],
                0.007,
                0.001,
              ),
            )
          : 0
      return mix(mix(GOLD, '#d9b915', step(0.1, -0.9, n.y)), RED, mark)
    }
    if (!/BodySkin/.test(node)) {
      const slit =
        p.z > 0.03
          ? Math.max(
              line(
                x,
                p.y,
                [
                  [0.02, 0.785],
                  [0.036, 0.797],
                ],
                0.0042,
                0.0008,
              ),
              oval(x, p.y, 0.013, 0.745, 0.004, 0.006, 0.001),
            )
          : 0
      return mix(p.y > 0.842 ? WINE : COAL, GOLD, slit)
    }
    if (p.y > 0.7) return x > 0.085 ? '#f5a52c' : RED
    if (x > 0.1 && p.y > 0.39 && p.y < 0.6 && x > 0.14)
      return p.y < 0.455 ? RED : p.y < 0.53 ? WINE : COAL
    return p.y < 0.28 ? RED : p.y < 0.37 ? WINE : COAL
  },
}
