// Veluza
import { eye, mix, step } from '../paint.mjs'

const [GREY, PINK] = ['#a7acae', '#e658ea']

export default {
  file: 'pm0976_00_00',
  look: '0,0.5,0.6,0.7',
  // It can shed its flesh: the slices and the bones repeat the whole body
  drop: ({ node }) => /Parts|Bone/.test(node),
  size: ({ material }) => (/A00|B00/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    if (material === 'Eye') {
      return eye('#24262a', p.z, p.y, {
        at: [0.593, 0.497],
        white: [0.035, 0.035],
        iris: [0.0255, 0.0255, '#1b1c20'],
        pupil: [0.0145, 0.0165, '#f0309c'],
      })
    }
    if (/Tra/.test(material))
      return mix(PINK, '#c63fd0', step(0.2, 0.35, Math.abs(p.y - 0.47)) * 0.5)
    if (material === 'BodyA01') return '#dc666c'
    if (material === 'BodyB01') return Math.abs(p.x) > 0.155 ? '#868b8e' : '#2d2f33'
    const flat = mix(GREY, '#caced0', step(-0.1, -0.7, n.y) * 0.6)
    const line = Math.abs(p.y - 0.5 + (p.z > 0.3 ? 0.02 : 0)) < 0.0035 && p.z < 0.48
    return line ? '#8478c0' : flat
  },
}
