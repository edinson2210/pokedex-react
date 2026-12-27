// Wormadam, in sand
import { eye, mix, step } from '../paint.mjs'

export const head = ({ material }, p, n, tip, up = 0.478) => {
  if (/SpcVco/.test(material) && !/ASpc/.test(material)) return tip
  const dark = mix('#62656a', '#3e4145', step(0.3, -0.8, n.y))
  if (material !== 'Eye') return dark
  return eye(dark, Math.abs(p.x), p.y, {
    at: [0.052, up],
    white: [0.0155, 0.028],
    pupil: [0.005, 0.016, '#1c1c20', 0, 0],
  })
}

export default {
  file: 'pm0413_12_00',
  look: '0,0.45,0.2,0.3',
  size: ({ material }) => (material === 'Eye' ? 1024 : 512),
  paint(part, p, n) {
    if (part.material === 'BodyC') return mix('#f4ebba', '#d8c98a', step(0.2, -0.9, n.y))
    if (part.material === 'BodyCSpc') {
      const spot = p.y < 0.45 && Math.abs(p.x) < 0.2
      return spot ? '#e85a3e' : mix('#c98655', '#96592f', step(0.3, -0.7, n.y))
    }
    return head(part, p, n, '#cf8a58')
  },
}
