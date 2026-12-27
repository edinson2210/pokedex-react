// Perrserker
import { eye, mix, step } from '../paint.mjs'

const [IRON, BEARD, BROWN] = ['#3f4745', '#f1eee9', '#c8aa89']

export default {
  file: 'pm0863_00_31',
  look: '0,0.72,0.2,0.62',
  pose: { turn: { LArm: [0, -14, -34], RArm: [0, 20, 44], RForeArm: [0, 30, -30] } },
  size: ({ material }) => (/Eye|Body0[01]$/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Eye/.test(material)) {
      return eye(IRON, x, p.y, {
        at: [0.103, 0.722],
        white: [0.058, 0.042, '#ff9626'],
        pupil: [0.0095, 0.026, '#1b1614', -0.006, -0.006],
        edge: [0.006, '#1f2423'],
        lid: (u, v) => v > 0.012 + u * 0.12,
      })
    }
    if (!/BodySkin/.test(node)) return material === 'Body00' ? '#ffffff' : '#36423e'
    if (material === 'Body02') return IRON
    if (material === 'Body01') {
      if (p.y < 0.66 && p.z > 0.2 && x < 0.18) return '#93303a'
      if (x > 0.32 && p.y > 0.88 + (0.4 - x) * 0.3) return '#f4f4f2'
      if (x < 0.052 && n.z > 0.45 && p.y > 0.77)
        return Math.abs(((((p.y * 24) % 1) + 1) % 1) - 0.5) < 0.07 ? '#9b9d9e' : '#f4f4f2'
      return mix(IRON, '#59635f', step(0.1, 1, n.y))
    }
    const beard = p.y > 0.24 && p.y < 0.69 && x < 0.31 && (p.z > 0.13 || p.y > 0.5)
    return beard ? mix(BEARD, '#d3cdc6', step(0.1, -0.9, n.y)) : BROWN
  },
}
