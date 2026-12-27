// Morgrem
import { eye, mix, oval, step } from '../paint.mjs'

const [PINK, NIGHT, RED, GREEN] = ['#f0327f', '#4b4470', '#ff4046', '#14dc8c']

export default {
  file: 'pm0860_00_00',
  look: '0,0.8,0.3,0.55',
  pose: {
    turn: {
      LArm: [0, -10, -40],
      RArm: [0, 10, 30],
      LForeArm: [0, -30, 12],
      RForeArm: [0, 40, -30],
    },
  },
  size: () => 1024,
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      return eye(PINK, p.x, p.y, {
        at: [0.1, 0.842],
        white: [0.047, 0.034],
        iris: [0.0125, 0.017, '#f03038', -0.008, -0.004],
        pupil: [0.0045, 0.008, '#2a0a14', -0.008, -0.004],
        edge: [0.006, '#33244a'],
        lid: (u, v) => v > 0.011 - u * 0.12,
      })
    }
    if (material === 'BodyA') {
      if (p.y > 0.66 && p.y < 0.78 && p.z > 0.3) return '#ffffff'
      if (x > 0.19 && p.y > 0.68)
        return mix(PINK, RED, n.z > 0.3 ? oval(x, p.y, 0.262, 0.835, 0.03, 0.07, 0.005) : 0)
      if (
        p.z < 0.12 ||
        (p.y > 0.63 && p.z < 0.2) ||
        (x > 0.09 && x < 0.2 && p.y > 0.41 && p.y < 0.63 && p.z < 0.165)
      )
        return NIGHT
      return p.y < 0.43 - x * 0.4 ? GREEN : PINK
    }
    // Hair over one side of the face
    const curtain = p.x < -0.055 - (0.9 - p.y) * 0.03 && p.y < 0.93
    const hair = p.z < 0.24 || p.y > 0.915 + x * -0.1 || curtain
    const nose = x < 0.055 && p.z > 0.335 && p.y > 0.79
    if (hair && !nose) return NIGHT
    const nostril = oval(p.x, p.y, 0, 0.838, 0.007, 0.011, 0.002)
    const mouth = Math.abs(p.y - (0.745 + x * 0.08)) < 0.006 ? 1 : 0
    return mix(mix(PINK, RED, nostril), '#7a1240', mouth)
  },
}
