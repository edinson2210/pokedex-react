// Keldeo, resolute form
import { eye, mix, oval, step } from '../paint.mjs'

const [CREAM, SKY, BLUE, RED] = ['#f8ecac', '#5fbdf0', '#1f6fb2', '#ea4a26']

export default {
  file: 'pm0647_12_00',
  look: '0.03,0.65,0.2,0.4',
  size: ({ material }) => (/Eye|A03|A00/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    if (material === 'BodyB00') return mix(RED, '#c23315', step(0.1, -0.9, n.y))
    if (material === 'BodyB01')
      return p.x < -0.135 ? '#67b53c' : p.x < -0.085 ? '#f7a85c' : '#3f9ea0'
    if (material === 'BodyA02') return Math.abs(((p.z * 11) % 1) - 0.5) < 0.05 ? '#154f86' : BLUE
    if (material === 'BodyA01') return SKY
    if (/Pururill/.test(material)) return mix(SKY, '#a7def8', step(-0.35, -0.68, p.z))
    if (/Eye/.test(material))
      return eye(CREAM, p.z, p.y, {
        at: [0.302, 0.622],
        edge: [0.0035, '#26262c'],
        white: [0.0225, 0.037],
        iris: [0.0155, 0.032, '#5667b0', 0.005],
        pupil: [0.0075, 0.017, '#20202a', 0.007],
        light: [0.004, 0.014, 0.005],
      })
    if (material === 'Mouth') return p.y > 0.555 && p.y < 0.561 ? '#7b4a3c' : CREAM
    if (material === 'BodyA03')
      return p.y > 0.545 && p.z > 0.17 ? CREAM : mix(SKY, '#3f9fd6', step(0, -0.9, n.y))
    if (p.y < 0.05 || (p.y < 0.14 - Math.abs(((p.x - 0.035) % 0.1) - 0.05) * 0.4 && n.z > 0.5))
      return BLUE
    return mix(CREAM, '#dccb7e', step(0, -0.9, n.y))
  },
}
