// Sandshrew, Alola form
import { eye, mix, step } from '../paint.mjs'

const ICE = '#e6f4f9'
const YELLOW = '#f3dc7c'

/** Bricks of ice, drawn around the body */
export const bricks = (p, row, column, color, seam) => {
  const y = p.y / row
  const a = (Math.atan2(p.x, p.z - 0.05) / Math.PI) * column + (Math.floor(y) % 2) * 0.5
  const near = Math.min(Math.abs(y - Math.round(y)) * row, Math.abs(a - Math.round(a)) * 0.24)
  return mix(color, seam, 1 - step(0.0025, 0.005, near))
}

export default {
  file: 'pm0027_61_00',
  // A second tail that replaces the first one when it rolls up
  cut: ({ node }, p) => /BodyBSkin/.test(node) && p.y < 0.41,
  pose: { turn: { TailA1: [30, 0, 0], TailA2: [16, 0, 0], TailA3: [10, 0, 0] } },
  size: () => 1024,
  paint({ material }, p, n) {
    if (material === 'Eye') {
      return eye(YELLOW, p.z + (p.y - 0.815) * 0.25, p.y, {
        at: [0.27, 0.815],
        white: [0.031, 0.05, '#17151c'],
        iris: [0.016, 0.02, '#33558f', 0.001, -0.018],
        light: [0.006, 0.026, 0.0095],
      })
    }
    if (material === 'BodySpc00') return '#aab3bd'
    if (/BodyIce/.test(material))
      return bricks(p, 0.1, 4, mix(ICE, '#bcd9e6', step(0.1, -0.9, n.y)), '#9fc3d3')
    return mix(YELLOW, '#e3bf52', step(0.2, -0.8, n.y) * 0.6)
  },
}
