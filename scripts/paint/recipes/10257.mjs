// Maushold, a family of three
import { line, mix, oval, step } from '../paint.mjs'

const [WHITE, SHADE, CLOTH, INK] = ['#fcfcfd', '#d5d7e0', '#dbe4f3', '#232126']
/** The middle of each one in the file, its size, and where it goes */
const WHO = {
  A: { x: -0.325, eyes: [0.128, 0.468, 0.031], to: [0.325, 0.12] },
  B: { x: -1.49, eyes: [0.128, 0.468, 0.031], to: [0.86, -0.2] },
  C: { x: 0.675, eyes: [0.1, 0.3, 0.021], to: [-0.07, 0.08] },
}
const whoOf = (node) => WHO[/(?:Body|Tail)([A-D])/.exec(node)[1]]

export default {
  file: 'pm0925_11_00',
  look: '-0.1,0.45,0.3,0.7',
  // Each one is twice in the file, with two faces
  drop: ({ node }) => /01Skin/.test(node) || !whoOf(node),
  size: ({ material }) => (/00|Eye/.test(material) ? 1024 : 512),
  paint({ node }, p, n) {
    const {
      x: middle,
      eyes: [u, v, r],
    } = whoOf(node)
    const x = Math.abs(p.x - middle)
    let color = mix(WHITE, SHADE, step(-0.1, -1, n.y))
    if (p.z < 0.02 || /Tail/.test(node)) return color
    if (p.y < v - 0.22 && p.y > v - 0.36 && x < 0.15 && p.z > 0.05) return CLOTH
    if (x > u * 2.35) return color
    color = mix(color, INK, oval(x, p.y, u, v, r * 0.9, r * 1.15, 0.002))
    color = mix(
      color,
      '#ffffff',
      oval(x, p.y, u - r * 0.2, v + r * 0.45, r * 0.28, r * 0.34, 0.002),
    )
    color = mix(color, INK, oval(x, p.y, 0, v - r * 1.05, r * 0.42, r * 0.28, 0.002))
    const smile = [
      [0, v - r * 1.75],
      [r * 0.45, v - r * 2.05],
      [r * 0.85, v - r * 1.75],
    ]
    return mix(color, INK, line(x, p.y, smile, 0.0035, 0.0015))
  },
  move({ node }, p) {
    const {
      to: [x, z],
    } = whoOf(node)
    p.x += x
    p.z += z
  },
}
