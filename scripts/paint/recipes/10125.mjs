// Oricorio, sensu style
import { eye, mix, step } from '../paint.mjs'

const [LILAC, AQUA, ROSE, PINK] = ['#9296df', '#a8ecee', '#e9cdf2', '#f6a9bb']
/** A fan: lilac, then rose, and aqua at its border */
const fan = (t) => (t > 1 ? AQUA : t > 0.72 ? ROSE : LILAC)

export default {
  file: 'pm0741_14_00',
  look: '0,0.72,0.2,0.4',
  drop: ({ node }) => /CloseWing/.test(node),
  size: ({ material }) => (/Eye|Body00/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Body01') return PINK
    const skin = mix(LILAC, '#7074c0', step(0, -0.9, n.y))
    if (material === 'Eye')
      return eye(p.x * p.x < 0.001 ? skin : skin, x, p.y, {
        at: [0.088, 0.7],
        white: [0.019, 0.026, '#fbfbff'],
        pupil: [0.0125, 0.02, '#2a2a3c', -0.002, -0.004],
        light: [-0.004, 0, 0.004],
        edge: [0.003, '#5054a0'],
        lid: (_, v) => v > 0.004,
      })
    if (x > 0.565) return fan((x - 0.56) / 0.17 + Math.abs(p.y - 0.575) * 0.6)
    if (p.y > 0.81 || (x > 0.13 && p.y > 0.76)) return fan(Math.hypot(p.x, p.y - 0.78) / 0.165)
    if (x > 0.15) return fan((0.58 - p.y) / (0.33 - Math.abs(x - 0.34) * 0.75) + 0.18)
    if (p.z < -0.14) return fan((-0.14 - p.z) / 0.23)
    return skin
  },
}
