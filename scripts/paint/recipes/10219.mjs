// Toxtricity gigamax, amped form
import { line, mix, noise, oval, step } from '../paint.mjs'

const PURPLE = '#4a2a70'
const PINK = '#c065a4'

export default {
  file: 'pm0849_81_00',
  // The guitar of lightning only appears in one of its attacks
  drop: ({ material }) => material === 'BodyCInc',
  glow: ({ material }) => /BInc/.test(material),
  size: ({ material }) => (material === 'BodyA' || material === 'Eye' ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      // Masks with the shape of a flash
      const eye = Math.max(
        oval(x, p.y, 0.028, 0.846, 0.015, 0.0075, 0.001),
        line(
          x,
          p.y,
          [
            [0.01, 0.8415],
            [0.028, 0.846],
            [0.049, 0.8565],
          ],
          0.0028,
        ),
      )
      const edge = Math.max(
        oval(x, p.y, 0.028, 0.846, 0.0175, 0.01, 0.001),
        line(
          x,
          p.y,
          [
            [0.009, 0.841],
            [0.028, 0.846],
            [0.051, 0.8575],
          ],
          0.005,
        ),
      )
      return mix(mix(PURPLE, '#6ad6e0', edge), '#fff27a', eye)
    }
    if (material === 'BodyBInc01')
      return mix('#ffb52e', '#fff3a8', noise(p.x * 30, p.y * 22, p.z * 22))
    if (material === 'BodyBInc02')
      return mix('#8fe4f2', '#e9fbff', noise(p.x * 30, p.y * 22, p.z * 22))
    if (material === 'BodyAInc') return mix('#b8539a', '#e79ace', step(-0.3, 1, n.y))
    // Pink throat, belly and soles, with flashes on the limbs
    const belly =
      step(0.1, 0.5, n.z) * step(0.055, 0.045, x) * step(0.42, 0.46, p.y) * step(0.825, 0.81, p.y)
    const sole = p.y < 0.234 || (x > 0.27 && n.y < -0.6) ? 1 : 0
    const flash =
      Math.abs(((((p.y * 9 + x * 5) % 1) + 1) % 1) - 0.5) < 0.07 && (x > 0.13 || p.y < 0.38)
        ? 0.8
        : 0
    return mix(PURPLE, PINK, Math.max(belly, sole, flash))
  },
}
