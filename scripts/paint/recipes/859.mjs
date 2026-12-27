// Impidimp
import { eye, mix, oval, step } from '../paint.mjs'

const [PINK, NIGHT, RED] = ['#f48bc4', '#4a4372', '#ee3f52']

export default {
  file: 'pm0859_00_00',
  look: '0,0.72,0.1,0.65',
  pose: {
    turn: {
      LArm: [0, -10, 18],
      RArm: [0, 10, -24],
      LForeArm: [0, -10, -20],
      RForeArm: [0, 10, 30],
    },
  },
  size: ({ material }) => (/Eye|Body00$/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      // A mask that ends in waves over the eyes
      const wave = 0.875 - 0.03 * Math.abs(Math.sin(x * 17))
      return eye(mix(NIGHT, PINK, step(wave - 0.003, wave + 0.003, p.y)), x, p.y, {
        at: [0.135, 0.73],
        white: [0.083, 0.092],
        pupil: [0.0105, 0.0125, '#17131f', -0.01, 0.004],
        edge: [0.006, '#2c2748'],
      })
    }
    if (material === 'Body00Vco') return NIGHT
    if (material === 'Body01') return !/BodySkin/.test(node) ? NIGHT : p.y > 0.53 ? '#ffffff' : PINK
    const ear = n.z > 0.3 ? oval(x, p.y, 0.335, 0.76, 0.042, 0.095, 0.006) : 0
    const nose = p.z > 0.25 ? oval(x, p.y, 0, 0.665, 0.009, 0.014, 0.002) : 0
    return mix(PINK, RED, Math.max(ear, nose))
  },
}
