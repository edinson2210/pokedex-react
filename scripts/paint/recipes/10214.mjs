// Drednaw gigamax
import { mix, noise, oval, step } from '../paint.mjs'

const TEAL = '#4aa3a8'
const ORANGE = '#e8952e'

export default {
  file: 'pm0834_81_00',
  pose: { turn: { Tail1: [34, 0, 0], Tail2: [16, 0, 0], Tail3: [10, 0, 0] } },
  size: ({ node, material }) =>
    /BodySkin|ShellSkin/.test(node) || material === 'Eye' ? 1024 : 512,
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    const grain = noise(p.x * 14, p.y * 14, p.z * 14)
    if (material === 'Eye') {
      const eye = oval(x, p.y, 0.047, 0.832, 0.011, 0.0085, 0.001)
      const open = p.y < 0.843 - (0.058 - x) * 0.55 ? eye : 0
      let color = mix('#24395f', '#ff5fae', open)
      if (open > 0.5) color = mix(color, '#ffe0f0', oval(x, p.y, 0.046, 0.832, 0.004, 0.004, 0.001))
      return color
    }
    if (/Shell/.test(node)) {
      return material === 'BodyB01'
        ? mix('#b03a26', '#7f2219', grain * 0.7 + step(0.2, -0.6, n.y) * 0.4)
        : mix(ORANGE, '#c06f1c', step(0.2, -0.6, n.y) * 0.7 + grain * 0.2)
    }
    if (/Head/.test(node)) {
      if (material === 'BodyB00') return mix(ORANGE, '#f4b65a', step(0, 1, n.y))
      if (material === 'BodyA01') return '#f3ead8'
      return '#24395f'
    }
    if (material === 'BodyB00') {
      // Ridges of the belly, spikes everywhere else
      return p.z > 0.12 && x < 0.12 ? '#f8d79c' : mix('#c98a1e', '#eab33e', step(0, 1, n.y))
    }
    if (material === 'BodyA01')
      return mix('#f0b266', '#d98d42', step(0.45, 0.65, p.y) * 0.7 + grain * 0.2)
    // Its huge lower jaw is dark, and so is what it covers
    const neck = step(0.6, 0.72, p.y) * step(0.02, 0.14, p.z) * step(0.34, 0.2, x)
    const claw = p.y < 0.29 && p.z > 0.19 && Math.abs((((x - 0.21) / 0.045 + 10) % 1) - 0.5) < 0.24
    if (claw && x > 0.2) return '#f6f1ec'
    const band = Math.abs(((p.y * 9) % 1) - 0.5) < 0.035 ? 0.5 : 0
    const base = mix(mix(TEAL, '#7cc6c2', step(0, 1, n.y) * 0.5), '#2c6f7c', band)
    return /BodySkin/.test(node)
      ? base
      : mix('#2b466e', '#3d6288', Math.max(neck * 0, step(-0.3, 1, n.y)))
  },
}
