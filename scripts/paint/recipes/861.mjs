// Grimmsnarl
import { eye, mix, noise, step } from '../paint.mjs'

const [NIGHT, GREEN, RED] = ['#554d78', '#1ce08c', '#e2355f']
const MIDDLE = 0.0885

export default {
  file: 'pm0861_00_00',
  look: '0.09,0.83,0.05,0.34',
  // One arm is unravelled in the file, ready to attack: it takes the shape of the other one
  drop: ({ node, material }) => /RArm/.test(node) || material === 'BodyC02',
  mirror: { part: ({ node }) => /LArm/.test(node), x: MIDDLE },
  size: ({ material }) => (/A01|Eye/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x - MIDDLE)
    if (/Eye/.test(material)) {
      return eye(GREEN, x, p.y, {
        at: [0.036, 0.856],
        white: [0.0175, 0.0145],
        iris: [0.0065, 0.0085, '#ea2a3c', -0.004],
        edge: [0.0025, '#23362f'],
        lid: (u, v) => v > 0.002 + u * 0.5,
      })
    }
    if (material === 'BodyB02') return '#ffffff'
    if (material === 'BodyB01') {
      if (!/BodySkin|Arm/.test(node) && p.y > 0.8)
        return n.z > 0.35 && x > 0.105 && x < 0.135 && p.y < 0.945 ? RED : GREEN
      return p.y > 0.6 && p.y < 0.72 ? RED : GREEN
    }
    return mix(
      NIGHT,
      '#40395f',
      noise(p.x * 40, p.y * 8, p.z * 40) * 0.7 + step(0.3, -0.8, n.y) * 0.3,
    )
  },
}
