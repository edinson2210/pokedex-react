// Corsola, Galar form
import { eye, line, mix, noise, step } from '../paint.mjs'

export default {
  file: 'pm0222_00_31',
  size: ({ material }) => (/Body00|Mouth/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    const stone = mix('#e6e5e8', '#b9b8bf', step(0.3, -0.9, n.y))
    if (material === 'Eye') {
      return eye(stone, x + (p.y - 0.325) * 0.32, p.y, {
        at: [0.078, 0.327],
        white: [0.02, 0.038, '#f268b0'],
        iris: [0.024, 0.024, '#22161e', 0, 0.024],
        light: [-0.002, 0.012, 0.0062],
        edge: [0.0035, '#3b2a35'],
      })
    }
    if (material === 'Mouth')
      return mix(
        stone,
        '#4a474f',
        line(
          x,
          p.y,
          [
            [0, 0.296],
            [0.032, 0.282],
          ],
          0.0028,
          0.001,
        ),
      )
    if (material === 'Feeler00')
      return mix(
        '#ffffff',
        '#dcdde6',
        step(0.2, -0.8, n.y) * 0.6 + noise(p.x * 20, p.y * 20, p.z * 20) * 0.2,
      )
    // Grey stains, like coral that lost its life
    const stain = noise(p.x * 8 + 3, p.y * 8, p.z * 8)
    return mix(stone, '#a9a8b0', step(0.7, 0.73, stain) * (p.y < 0.32 ? 1 : 0))
  },
}
