// Eevee gigamax
import { line, mix, noise, oval, step } from '../paint.mjs'

const BROWN = '#a9612f'
const CREAM = '#f3e8c6'

function ear({ x, y, z }, n) {
  const side = Math.abs(x)
  // Its middle, from the root to the tip
  const t = (y - 0.6) / 0.4
  const middle = 0.112 + t * 0.125
  const wide = 0.062 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) * 0.98
  const inside = n.z > 0.1 && z > 0.3 && t > 0.1 && t < 0.92 ? wide - Math.abs(side - middle) : -1
  return mix(mix(BROWN, '#7d4320', step(0.8, 1, y)), '#4a2417', step(0.012, 0.018, inside))
}

function face(p) {
  const [x, y] = [Math.abs(p.x), p.y]
  let color = mix('#b56b35', BROWN, step(0.38, 0.5, y))
  const eye = oval(x, y, 0.0735, 0.427, 0.0285, 0.05)
  color = mix(color, '#241a17', eye)
  if (eye > 0) {
    const inner = oval(x, y, 0.0735, 0.425, 0.0235, 0.0445)
    color = mix(color, mix('#7a3b22', '#3a2219', step(0.385, 0.43, y)), inner)
    color = mix(color, '#120c0c', oval(x, y, 0.0735, 0.432, 0.0145, 0.028))
    // Light on the same side in both eyes
    color = mix(color, '#ffffff', oval(p.x, y, p.x > 0 ? 0.0665 : -0.0805, 0.4525, 0.0088, 0.0145))
    color = mix(color, '#e8b08a', oval(x, y, 0.0735, 0.394, 0.012, 0.006, 0.003) * 0.8)
  }
  color = mix(
    color,
    '#5a2f1a',
    line(
      x,
      y,
      [
        [0.048, 0.492],
        [0.066, 0.502],
        [0.084, 0.4995],
      ],
      0.0018,
    ),
  )
  color = mix(color, '#2a1714', oval(p.x, y, 0, 0.3835, 0.0068, 0.0044))
  return mix(
    color,
    '#4a2417',
    line(
      x,
      y,
      [
        [0, 0.3585],
        [0.011, 0.354],
        [0.022, 0.3565],
        [0.028, 0.3625],
      ],
      0.0016,
    ),
  )
}

export default {
  file: 'pm0133_81_00',
  size: ({ node, material }) => (/Head/.test(node) && material !== 'Mouth' ? 1024 : 512),
  paint({ material, node }, p, n) {
    if (material === 'BodyB01') return mix('#b5793c', '#8a5228', step(0.1, 0.2, p.y))
    if (material === 'BodyB00') {
      const lock = noise(p.x * 13, p.y * 7, p.z * 13)
      return mix(
        mix('#dfcd9c', CREAM, step(0.1, 0.24, p.y)),
        '#e2d0a2',
        step(0.6, 0.85, lock) * 0.7,
      )
    }
    if (/Head/.test(node)) return p.y > 0.585 ? ear(p, n) : face({ ...p, x: p.z > 0.28 ? p.x : 9 })
    if (/Tail/.test(node)) {
      // The tip is cream, with a border in peaks
      const around = Math.atan2(p.y - 0.24, p.x) * 5
      const border = -0.27 - 0.035 * Math.abs(((around / Math.PI) % 1) * 2 - 1)
      return mix(CREAM, '#a9612f', step(border - 0.004, border + 0.004, p.z))
    }
    return mix('#c98a48', BROWN, step(0.05, 0.22, p.y))
  },
}
