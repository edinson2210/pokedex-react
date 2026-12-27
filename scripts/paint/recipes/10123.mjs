// Oricorio, pom-pom style
import { eye, mix, step } from '../paint.mjs'

const [YELLOW, PALE, PINK] = ['#f7ea12', '#fbf8c0', '#f3a5b6']

export default {
  file: 'pm0741_12_00',
  look: '0,0.75,0.2,0.4',
  drop: ({ node }) => /Closewing/.test(node),
  size: ({ material }) => (/Eye|Body00/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    if (material === 'BodyVco01') return PINK
    if (/Vco00|Body01/.test(material)) return mix(YELLOW, '#cfbf00', step(0.1, -0.9, n.y))
    if (material === 'Body02') return '#fbfbf8'
    const skin = mix(PALE, '#e2dc8a', step(0, -0.9, n.y))
    if (material !== 'Eye')
      return p.z > 0.12 && p.y > 0.545 && p.y < 0.565 + Math.abs(p.x) * 0.5 ? YELLOW : skin
    return eye(skin, Math.abs(p.x), p.y, {
      at: [0.108, 0.785],
      white: [0.02, 0.036, '#26222a'],
      light: [-0.004, 0.015, 0.0075],
    })
  },
}
