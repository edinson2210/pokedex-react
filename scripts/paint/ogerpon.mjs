// Ogerpon with each of its masks: the mask and the cloak change
import { eye, line, mix, oval, step } from './paint.mjs'

const [GREEN, LEAF, ORANGE, INK, STAR, SPOT] = [
  '#4f9d2b',
  '#6fc33a',
  '#f59a22',
  '#3b3a3e',
  '#ffffff',
  '#f7d925',
]
/** Its middle, that is not the one of the file */
export const X = 0.025

export const ogerpon = ({ file, cloak: [main, sleeve, hem], mask }) => ({
  file,
  look: '0.025,0.58,-0.2,0.34',
  drop: ({ node }) => /Branch|Tentacle|Feeler|Wepon/.test(node),
  size: ({ node, material }) => (/Face|BodyB|Coat/.test(node + material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x - X)
    if (/BodyBSkin/.test(node)) return mask({ material, x, y: p.y, z: p.z, n })
    if (/Coat/.test(node)) {
      if (p.z > -0.29 && x < 0.165) return INK
      const color = p.y < 0.335 + x * 0.1 ? hem : x > 0.205 ? sleeve : main
      return mix(color, INK, step(0.1, -0.95, n.y) * 0.35)
    }
    if (/leg/.test(node)) return material === 'BodyA00' ? LEAF : INK
    if (material === 'BodyA03') return STAR
    if (material === 'BodyA04') return SPOT
    if (!/Face/.test(node)) {
      const spot =
        oval(p.x, p.y, 0.09, 0.36, 0.026, 0.028) + oval(p.x, p.y, -0.035, 0.31, 0.02, 0.022)
      return spot > 0.5 && p.z > -0.3 ? SPOT : mix(GREEN, '#357518', step(0.1, -0.9, n.y))
    }
    if (material === 'BodyA00' && p.y > 0.62 + x * 0.1) return LEAF
    let color = mix(ORANGE, '#d97a10', step(0, -0.9, n.y))
    if (p.y > 0.598 - Math.abs(Math.sin(x * 42)) * 0.022) return GREEN
    if (material === 'BodyA01' && Math.abs(p.y - 0.482 - x * x * 5) < 0.003 && x < 0.035)
      return '#7a2f1c'
    for (const [u, v] of [
      [0.085, 0.503],
      [0.07, 0.588],
    ])
      color = mix(color, '#2f2418', oval(x, p.y, u, v, 0.008, 0.007, 0.001))
    color = eye(color, x, p.y, {
      at: [0.05, 0.542],
      edge: [0.003, '#3a2412'],
      white: [0.024, 0.031, '#f9e04a'],
      light: [0, 0, 0.0001],
    })
    const [u, v] = [x - 0.05, p.y - 0.542]
    const turn = Math.atan2(u, v)
    const star = Math.hypot(u, v) < 0.0085 + 0.0095 * Math.cos(turn * 5) ** 3
    return star ? STAR : color
  },
  // Its mask goes aside, so that its face is seen
  move({ node }, p) {
    if (/BodyBSkin/.test(node)) p.set(p.x - 0.23, p.y + 0.06, p.z - 0.06)
  },
})
