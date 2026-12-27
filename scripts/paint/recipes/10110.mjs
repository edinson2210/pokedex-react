// Graveler, Alola form
import { eye, line, mix, noise, step } from '../paint.mjs'

const ROCK = '#a7b2ae'

export default {
  file: 'pm0075_61_00',
  pose: {
    turn: {
      LArm: [0, -15, -22],
      LForeArm: [0, -20, -40],
      RArm: [0, 15, 22],
      RForeArm: [0, 20, 40],
    },
  },
  size: ({ material }) => (/BodyA|Eye/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      return eye(ROCK, x, p.y, {
        at: [0.105, 0.545],
        white: [0.072, 0.048],
        pupil: [0.014, 0.026, '#15171c', -0.022, -0.008],
        light: [-0.017, 0.004, 0.0055],
        edge: [0.005, '#47514f'],
      })
    }
    if (material === 'BodyC01') return '#28323c'
    if (material === 'BodyB') return mix('#ffa51f', '#ffd257', step(0, 1, n.y))
    const smile =
      p.z > 0.2
        ? line(
            x,
            p.y,
            [
              [0, 0.462],
              [0.12, 0.47],
              [0.2, 0.488],
            ],
            0.009,
            0.003,
          )
        : 0
    const stone = mix(
      ROCK,
      '#7f8b88',
      step(0.1, -0.9, n.y) * 0.6 + noise(p.x * 9, p.y * 9, p.z * 9) * 0.2,
    )
    return mix(stone, '#c2585c', smile)
  },
}
