// Minior without its shell: the seven of them only change the colour of their core
import { mix, step } from './paint.mjs'

export const minior = ({ file, core, light, dark }) => ({
  file,
  look: '0,0.5,0.2,0.5',
  // Its shell, the pieces of it on the ground, and all of its mouths but one
  drop: ({ node }) => /Feeler|Shell|Mouth[B-F]/.test(node),
  size: ({ node }) => (/Core/.test(node) ? 1024 : 512),
  paint({ node, material }, p, n) {
    if (/Mouth/.test(node)) return mix(light, '#ffffff', 0.7)
    if (/Eye/.test(node))
      return Math.abs(p.x - 0.018) < 0.21 ? '#ffffff' : mix(light, '#ffffff', 0.62)
    if (material === 'BodyBInc') return mix('#ffffff', '#e4e4ec', step(0.2, -0.8, n.y))
    const [dx, dy, dz] = [p.x - 0.018, p.y - 0.485, p.z + 0.178]
    const away = Math.hypot(dx, dy, dz)
    let color = mix(core, light, step(-0.2, 0.9, n.y * 0.6 + n.z * 0.5) * 0.75)
    color = mix(color, dark, step(-0.2, -1, n.y) * 0.4)
    // The bands where its points come out
    if (away > BALL + 0.02) return away > BALL + 0.05 ? mix(light, '#ffffff', 0.45) : dark
    // Triangles, between its points
    const turn = Math.atan2(dx, dy)
    for (const [at, high] of TRIANGLES) {
      const from = Math.abs(Math.atan2(Math.sin(turn - at), Math.cos(turn - at)))
      const up = Math.hypot(dx, dy) / away - high
      if (up > 0 && up < 0.15 && from * 0.55 < up * 0.8) return dark
    }
    return color
  },
})

/** Radius of its core, without the points */
const BALL = 0.33
/** Turn from the top, and how far from the middle of the front */
const TRIANGLES = [
  [0, 0.6],
  [Math.PI, 0.78],
  [1.95, 0.74],
  [-1.95, 0.74],
]
