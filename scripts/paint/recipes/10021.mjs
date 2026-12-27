// Landorus, therian form
import { eye, mix, oval, roll, step } from '../paint.mjs'

const [ORANGE, SHADE, ROSE, WHITE, WOOD] = ['#f58a22', '#d26c10', '#c9808f', '#f7f7f5', '#7a6353']

export default {
  file: 'pm0645_12_00',
  look: '0,0.75,1,0.4',
  size: ({ material }) => (/A00|B00|Eye/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (/Buffron|AVco01/.test(material)) {
      if (/Buffron/.test(material) && n.y < 0.95 && p.y < 0.1 && p.z > 0.75 && x > 0.3) return ROSE
      return mix(WHITE, '#d4d3d8', step(0.1, -0.9, n.y))
    }
    if (material === 'BodyA01') {
      const ends = x > 0.274
      return ends ? '#d9d5d0' : mix(WHITE, '#cfcfd4', step(0, -0.9, n.y))
    }
    if (/AVco00|B01/.test(material)) return ROSE
    if (material === 'BodyA02') return WHITE
    if (material === 'BodyB02') return '#3d7fd0'
    if (material === 'Eye')
      return eye(ORANGE, x, p.y, {
        at: [0.058, 0.778],
        edge: [0.005, '#26201c'],
        white: [0.029, 0.023, '#f9d93c'],
        pupil: [0.006, 0.0075, '#1c1a19'],
        lid: (u, v) => v > 0.013 + u * 0.55,
      })
    if (material === 'BodyB00' && p.z < 0.02) return mix(WOOD, '#5c493c', step(0.1, -0.9, n.y))
    const skin = mix(ORANGE, SHADE, step(0, -0.9, n.y))
    if (p.y < 0.075) return ROSE
    // Bands on its legs and round marks on its sides
    const leg = p.y < 0.47 && (x > 0.13 || p.z < 0.35)
    if (
      leg &&
      [0.21, 0.31, 0.41].some((y) => Math.abs(p.y - y - 0.02 * Math.sin(p.z * 40)) < 0.018)
    )
      return ROSE
    let mark = 0
    for (const z of [0.18, 0.42, 0.66])
      mark = Math.max(mark, oval(p.z, p.y, z, 0.6, 0.05, 0.05, 0.004))
    return mix(skin, ROSE, x > 0.05 && p.y > 0.48 ? mark : 0)
  },
  move({ material }, p, n) {
    if (/B0[01]/.test(material) && p.z < 0.12)
      roll(p, n, { from: 0.1, level: 0.62, radius: 0.42, turn: 3.0 })
  },
}
