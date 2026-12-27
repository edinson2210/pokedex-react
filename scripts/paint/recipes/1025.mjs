// Pecharunt
import { eye, line, mix, noise, oval, step } from '../paint.mjs'

const [PURPLE, NIGHT, MAGENTA, GLOW] = ['#5d419f', '#403c3e', '#cf2fa6', '#ff72f4']
const CENTRE = -1.1

export default {
  file: 'pm1025_00_00',
  look: '0,0.5,-0.9,0.7',
  // Its shell closed, and the chains of mochi of an attack
  drop: ({ node }) => /Chain|Closed/.test(node),
  glow: ({ material }) => material === 'BodyAInc00',
  size: ({ node, material }) => (/Inc|BodySkin/.test(`${node} ${material}`) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const x = Math.abs(p.x)
    if (/Openshell/.test(node)) {
      if (material === 'BodyAInc00')
        return mix('#ffd0fb', GLOW, step(0.05, 0.24, Math.hypot(p.y - 0.47, p.z - CENTRE)))
      if (material === 'BodyAInc01') {
        const a = (Math.atan2(p.y - 0.5, p.z - CENTRE) / Math.PI) * 4.5
        return Math.abs(a - Math.round(a) + (noise(p.y * 20, p.z * 20, 1) - 0.5) * 0.12) < 0.035
          ? GLOW
          : NIGHT
      }
      return mix(MAGENTA, '#a11f86', step(0.1, -0.9, n.y))
    }
    if (/HornB/.test(node)) return mix(PURPLE, MAGENTA, step(-1.32, -1.58, p.z))
    if (/Hand/.test(node)) return '#e23aa8'
    if (/HornA/.test(node)) return PURPLE
    const face = p.z > -1.04 ? oval(x, p.y, 0, 0.45, 0.115, 0.085, 0.004) : 0
    let color = mix(PURPLE, '#c32a8d', face)
    // Heavy eyelids over sleepy eyes, and two big teeth
    color = eye(color, x, p.y, {
      at: [0.058, 0.492],
      white: [0.036, 0.024],
      lid: (_, v) => v > 0.004,
    })
    if (p.z > -1.0 && x < 0.0245 && p.y < 0.462 && p.y > 0.418 + x * 0.35)
      color = x < 0.0015 ? '#8a1f66' : '#ffffff'
    return mix(
      color,
      '#f0eef4',
      p.z > -1.05
        ? line(
            x,
            p.y,
            [
              [0, 0.575],
              [0.045, 0.6],
            ],
            0.011,
            0.002,
          )
        : 0,
    )
  },
  move({ node }, p, n) {
    if (/Hand/.test(node)) {
      p.z += 0.02
      return
    }
    if (!/Openshell/.test(node)) return
    // Both halves open like wings, with the inside to the front
    const s = /Left/.test(node) ? 1 : -1
    const size = s > 0 ? 1 : 0.82
    const tilt = s * -0.3
    const flat = (x, y, z) => [s * z, y, -s * x]
    const [x, y, z] = flat(p.x, p.y - 0.47, p.z - CENTRE).map((one) => one * size)
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)]
    p.set(
      s * (s > 0 ? 0.5 : 0.43) + x * cos - y * sin,
      (s > 0 ? 0.72 : 0.58) + x * sin + y * cos,
      z + CENTRE - 0.02,
    )
    const [nx, ny, nz] = flat(n.x, n.y, n.z)
    n.set(nx * cos - ny * sin, nx * sin + ny * cos, nz)
  },
}
