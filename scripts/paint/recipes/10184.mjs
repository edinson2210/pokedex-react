// Toxtricity, low key form
import { eye, line, mix, step } from '../paint.mjs'

const [PURPLE, SHADE, SKY, LILAC] = ['#76409f', '#512a75', '#80cdf4', '#a862d2']

export default {
  file: 'pm0849_12_00',
  look: '0,0.75,0.2,0.4',
  size: ({ material }) => (/A01|Eye/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyBInc') return mix('#c9f0fa', '#8fd8f2', step(0.02, -0.12, p.z))
    if (material === 'BodyA02') return mix(LILAC, '#7d3fa6', step(0.3, -0.7, n.y))
    const skin = mix(PURPLE, SHADE, step(0, -0.9, n.y))
    if (material === 'BodyA03') return SKY
    if (/Eye/.test(material))
      return eye(skin, x, p.y, {
        at: [0.045, 0.753],
        white: [0.017, 0.0105],
        pupil: [0.0035, 0.005, '#241a30', -0.003],
        edge: [0.0025, '#2a183a'],
        lid: (u, v) => v > 0.003 + u * 0.4,
      })
    if (p.y > 0.77) return skin
    const front = n.z > 0.15 && p.z > 0.05
    // Its throat and its belly, that end in a point
    const wide = p.y > 0.58 ? 0.06 : p.y > 0.44 ? 0.066 : Math.max(0, (p.y - 0.235) * 0.3)
    if (front && p.y > 0.235 && x < wide) return SKY
    // Lightning on its legs
    if (p.y < 0.2 && p.y > 0.05) {
      const bolt = [
        [0.02, 0.165],
        [0.06, 0.135],
        [0.075, 0.155],
        [0.12, 0.115],
      ]
      const low = bolt.map(([u, v]) => [u, v - 0.065])
      if (Math.max(line(x, p.y, bolt, 0.007), line(x, p.y, low, 0.007)) > 0.5) return SKY
    }
    return skin
  },
}
