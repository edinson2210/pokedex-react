// Cursola
import { eye, line, mix, noise, step } from '../paint.mjs'

const MIDDLE = -0.008

export default {
  file: 'pm0864_00_31',
  look: '0,0.56,0.2,0.42',
  // Pieces that break off in its attacks repeat the whole ones
  drop: ({ node, material }) => /BodyA1_/.test(node) || /Feeler0[123]/.test(material),
  size: ({ material }) => (/Eye|Mouth|Feeler04/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x - MIDDLE)
    const shade = step(0.3, -0.9, n.y) * 0.5
    if (material === 'Eye') {
      return eye('#d3d3de', x, p.y, {
        at: [0.031, 0.562],
        white: [0.0125, 0.0175, '#ff5ba6'],
        iris: [0.005, 0.0085, '#ffffff'],
        edge: [0.002, '#8d3b66'],
      })
    }
    if (material === 'Mouth')
      return mix(
        '#d3d3de',
        '#54525e',
        line(
          x,
          p.y,
          [
            [0, 0.543],
            [0.016, 0.529],
          ],
          0.002,
          0.0006,
        ),
      )
    if (material === 'BodyB') return '#c9c9d6'
    if (material === 'BodyA')
      return n.y > 0.55 && p.y > 0.06 ? '#73737d' : mix('#e4e4de', '#b9b9b8', shade)
    if (material === 'Feeler04')
      return mix('#eff0f6', '#c5c7d8', shade + (1 - Math.abs(n.z)) * 0.35)
    return mix('#fafafc', '#d6d8e4', shade + noise(p.x * 26, p.y * 26, p.z * 26) * 0.35)
  },
}
