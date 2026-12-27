// Mr. Mime, Galar form
import { eye, line, mix, step } from '../paint.mjs'

const PINK = '#fbddd6'

export default {
  file: 'pm0122_00_31',
  pose: {
    turn: {
      LArm: [0, -10, -32],
      LForeArm: [0, -10, 78],
      RArm: [0, 10, 32],
      RForeArm: [0, 10, -78],
    },
  },
  size: ({ material }) => (/Eye|Mouth/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      return eye(PINK, x, p.y, {
        at: [0.0335, 0.836],
        white: [0.0195, 0.027],
        pupil: [0.0062, 0.0105, '#14161c', -0.003, -0.001],
        light: [-0.001, 0.005, 0.0026],
        edge: [0.0026, '#20222b'],
      })
    }
    if (material === 'Mouth') {
      const lips = line(
        x,
        p.y,
        [
          [0, 0.7575],
          [0.035, 0.7595],
          [0.057, 0.7655],
        ],
        0.0068,
        0.001,
      )
      const gap = line(
        x,
        p.y,
        [
          [0, 0.7575],
          [0.035, 0.7595],
          [0.055, 0.765],
        ],
        0.0012,
        0.0008,
      )
      return mix(mix(PINK, '#b4575a', lips), '#5c2a33', gap)
    }
    if (/BodyEnv/.test(material)) return mix('#93e2f2', '#5fbfe0', step(0.2, -0.7, n.y))
    if (material === 'Body01') return '#3b4c78'
    if (material === 'Body02') return '#fdfcfb'
    if (material === 'Body03') return '#729eea'
    return PINK
  },
}
