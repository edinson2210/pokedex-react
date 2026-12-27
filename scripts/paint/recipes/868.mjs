// Milcery
import { eye, line, mix, step } from '../paint.mjs'

const CREAM = '#fbf4d3'

export default {
  file: 'pm0868_00_00',
  look: '0,0.18,0.1,0.42',
  // Drops of an attack, in a row over its head
  drop: ({ node }) => !/BodySkin/.test(node),
  pose: { turn: { LArm: [0, 0, 62], RArm: [0, 0, -40] } },
  size: () => 512,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    const skin = mix(CREAM, '#ead9a4', step(0.2, -0.9, n.y) * 0.8)
    if (material === 'Eye')
      return eye(skin, x, p.y, {
        at: [0.066, 0.13],
        white: [0.0135, 0.0225],
        edge: [0.0035, '#cda671'],
      })
    if (material === 'Mouth')
      return mix(
        skin,
        '#bd9156',
        line(
          x,
          p.y,
          [
            [0, 0.0985],
            [0.009, 0.1],
            [0.0155, 0.105],
          ],
          0.0022,
          0.0008,
        ),
      )
    return skin
  },
}
