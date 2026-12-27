// Wugtrio
import { eye, mix, noise, step } from '../paint.mjs'

const RED = '#f04c65'
/** Each worm comes out of the rock: root, first heading in degrees and how much of it stays inside */
const WORMS = {
  A: { z: 0.128, root: [-0.075, 0.1], start: -118, hidden: 0.02, out: 0.06 },
  B: { z: -0.064, root: [0.03, 0.18], start: 22, hidden: 0.03, out: -0.05 },
  C: { z: -0.256, root: [0.085, 0.075], start: 112, hidden: 0.17, out: 0.07 },
}
const LENGTH = 0.462

export default {
  file: 'pm0961_00_00',
  look: '0.03,0.5,0.1,0.5',
  size: ({ material }) => (/Body00/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    if (material === 'Body01')
      return mix(
        '#5b7178',
        '#3d5057',
        step(0.5, -0.6, n.y) + (noise(p.x * 20, p.y * 20, p.z * 20) - 0.5) * 0.3,
      )
    const x = Math.abs(p.x - 0.0095)
    if (/Eye/.test(material))
      return eye(RED, x, p.y, {
        at: [0.0105, 0.9735],
        white: [0.0042, 0.0092, '#2a2f55'],
        light: [-0.0008, 0.0045, 0.0016],
      })
    const { z } = WORMS[node.match(/Body([ABC])Skin/)[1]]
    return p.y > 0.93 && p.y < 0.968 && p.z - z > 0.047 ? '#f6f2ec' : RED
  },
  move({ node, material }, p, n) {
    if (material === 'Body01') return
    const { z, root, start, hidden, out } = WORMS[node.match(/Body([ABC])Skin/)[1]]
    // It leaves in its first heading and turns up on the way
    const s = Math.max(0, p.y - 0.538) - hidden
    const angleAt = (t) => ((start * Math.PI) / 180) * (1 - step(-0.05, LENGTH * 0.62, t))
    let [x, y] = root
    const steps = 40
    for (let k = 0; k < steps; k++) {
      const a = angleAt((s * (k + 0.5)) / steps)
      x += (Math.sin(a) * s) / steps
      y += (Math.cos(a) * s) / steps
    }
    const a = angleAt(s)
    const u = (p.x - 0.0095) * 1.12
    const [nx, ny] = [n.x, n.y]
    p.set(x + u * Math.cos(a), y - u * Math.sin(a), (p.z - z) * 1.12 + 0.13 + out)
    n.set(nx * Math.cos(a) + ny * Math.sin(a), ny * Math.cos(a) - nx * Math.sin(a), n.z)
  },
}
