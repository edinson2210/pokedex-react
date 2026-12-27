// Geodude, Alola form
import { eye, mix, step } from '../paint.mjs'

const ROCK = '#b4c1d6'

export default {
  file: 'pm0074_61_00',
  pose: {
    turn: {
      LArm: [0, -15, 12],
      LForeArm: [0, -25, 80],
      RArm: [0, 15, -12],
      RForeArm: [0, 25, -80],
    },
  },
  size: () => 1024,
  paint({ material }, p, n) {
    if (/Eye/.test(material)) {
      return eye(ROCK, Math.abs(p.x), p.y, {
        at: [0.2, 0.425],
        white: [0.1, 0.085],
        pupil: [0.017, 0.034, '#15171c', -0.028, -0.012],
        light: [-0.021, 0.004, 0.007],
        edge: [0.008, '#4c566b'],
      })
    }
    if (material === 'BodyVco') return '#2b333f'
    return mix(ROCK, '#8794ad', step(0.1, -0.9, n.y) * 0.7)
  },
}
