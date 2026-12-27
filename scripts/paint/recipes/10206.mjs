// Snorlax gigamax
import { line, mix, noise, oval, step } from '../paint.mjs'

const BLUE = '#12749a'
const CREAM = '#efe3d4'

function hill({ x, y, z }) {
  const spot = noise(x * 11, y * 11, z * 11)
  let color = mix('#b9cc62', '#8fb04c', step(0.35, 0.65, spot))
  color = mix(color, '#2f7a4e', step(0.585, 0.62, y + spot * 0.03))
  // His belly shows under the hedge
  color = mix(CREAM, color, step(0.355, 0.385, y + (spot - 0.5) * 0.02))
  // The path climbs from the front to the tree
  const middle = 0.045 * Math.sin((y - 0.36) * 26)
  const wide = 0.026 + 0.03 * (1 - step(0.36, 0.5, y))
  const path = z > 0 ? 1 - step(wide - 0.004, wide + 0.004, Math.abs(x - middle)) : 0
  return mix(color, CREAM, path)
}

function tree({ x, y, z }) {
  const around = Math.hypot(x, z - 0.065)
  const grain = noise(x * 60, y * 9, z * 60)
  if (y > 0.655 && y < 0.79 && around < 0.05) return mix('#8a5532', '#5d3820', grain)
  if (y < 0.72) {
    // Little firs, and rocks on one side
    if (x > 0.07 && y > 0.6) return mix('#a8929c', '#7d6b78', noise(x * 30, y * 30, z * 30))
    return mix('#1b6b55', '#2f9472', step(0.6, 0.67, y))
  }
  const leaf = noise(x * 34, y * 34, z * 34)
  return mix('#0f5c4b', '#2b9270', leaf * 0.75 + step(0.75, 1, y) * 0.35)
}

function flowers({ x, y, z }) {
  if (y > 0.68) return x < 0 ? mix('#d2303a', '#8f1a26', noise(x * 60, y * 60, z * 60)) : '#d98364'
  const cell = 0.034
  const dot = [x, z].map((one) => ((((one / cell) % 1) + 1) % 1) - 0.5)
  return mix(
    mix('#e592a4', '#d47388', noise(x * 40, y * 40, z * 40)),
    '#ffd45e',
    1 - step(0.14, 0.2, Math.hypot(...dot)),
  )
}

/** The head lies behind, looking at the sky: its face is measured from above */
function head({ x, y, z }, n) {
  const [side, up] = [Math.abs(x), -z]
  // Cream mask with a notch over the nose
  const brow = 0.452 - 0.028 * (1 - step(0, 0.035, side))
  const mask =
    n.y > 0.1
      ? (1 - step(brow - 0.003, brow + 0.003, up)) *
        (1 - step(0.128, 0.134, side)) *
        step(0.2, 0.28, y)
      : 0
  let color = mix(BLUE, '#f3e8da', mask)
  color = mix(
    color,
    '#2a1c1c',
    line(
      side,
      up,
      [
        [0.032, 0.409],
        [0.055, 0.412],
        [0.088, 0.408],
      ],
      0.0032,
    ),
  )
  color = mix(
    color,
    '#2a1c1c',
    line(
      side,
      up,
      [
        [0, 0.362],
        [0.03, 0.362],
        [0.062, 0.367],
      ],
      0.0026,
    ),
  )
  const fang =
    Math.abs(side - 0.036) < 0.0095 * (1 - (up - 0.363) / 0.018) && up > 0.363 && up < 0.381
  return fang ? '#ffffff' : color
}

function foot({ x, y, z }) {
  const side = Math.abs(x)
  if (y > 0.268) return '#d9d2e4'
  const sole = z > 0.42 ? oval(side, y, 0.262, 0.185, 0.05, 0.052, 0.004) : 0
  return mix('#f4eadf', '#a08d7b', sole)
}

export default {
  file: 'pm0143_81_00',
  size: ({ material, node }) => (/Body|Head/.test(node) && material !== 'Mouth' ? 1024 : 512),
  paint({ material, node }, p, n) {
    if (/Head/.test(node)) return head(p, n)
    if (/Foot/.test(node)) return foot(p)
    if (/Hedge/.test(node)) {
      const leaf = noise(p.x * 45, p.y * 45, p.z * 45)
      return mix('#3f6a17', '#8dbb35', leaf * 0.6 + step(-0.3, 0.9, n.y) * 0.5)
    }
    if (/Tree/.test(node)) return material === 'BodyC01' ? flowers(p) : tree(p)
    if (/Weeds/.test(node)) return '#b9cf58'
    if (material === 'BodyB00') return hill(p)
    return Math.abs(p.x) > 0.572 ? '#eee9f2' : BLUE
  },
}
