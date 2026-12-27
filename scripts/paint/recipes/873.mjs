// Frosmoth
import { mix, noise, step } from '../paint.mjs'

export default {
  file: 'pm0873_00_00',
  look: '0,0.6,0.2,0.62',
  // Its eyelids closed and half closed, and flakes that fall from the wings
  drop: ({ node }) => /Eye[BCDE]/.test(node),
  size: ({ material }) => (material === 'BodyA01' ? 1024 : 512),
  paint({ node, material }, p, n) {
    if (/EyeA/.test(node)) return material === 'BodyA00' ? '#2f43b4' : '#d6f3b9'
    if (material === 'BodyB00') return '#def5e4'
    if (material === 'BodyA01') {
      // Crystals of ice on the wings
      const vein = Math.abs(((((Math.abs(p.x) * 6 + p.y * 9) % 1) + 1) % 1) - 0.5)
      const other = Math.abs(((((Math.abs(p.x) * 9 - p.y * 5) % 1) + 1) % 1) - 0.5)
      const flake = noise(p.x * 6, p.y * 6, 4)
      return mix(
        mix('#dfe5f5', '#b9c5e6', step(0.35, 0.7, flake)),
        '#f8fbff',
        step(0.09, 0.05, Math.min(vein, other)),
      )
    }
    return mix('#f8f9fe', '#a9b6ea', step(0.45, -0.9, n.y) * 0.75)
  },
}
