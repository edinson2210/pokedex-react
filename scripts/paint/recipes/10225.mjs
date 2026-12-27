// Duraludon gigamax
import { mix, noise, step } from '../paint.mjs'

const WHITE = '#f2f4f7'
const STONE = '#8d8380'

const lines = (u, v, size) => {
  const near = [v, v * 0.5 + u * 0.866, v * 0.5 - u * 0.866].map((one) => {
    const at = one / size
    return Math.abs(at - Math.round(at)) * size
  })
  return 1 - step(0.0022, 0.0042, Math.min(...near))
}

export default {
  file: 'pm0884_81_00',
  drop: ({ material }) => /Smoke/.test(material),
  size: ({ material }) => (/Inc0|AEnv00/.test(material) ? 1024 : 512),
  unwrap: ({ material }) => /BEnvInc/.test(material),
  paint({ material }, p, n) {
    if (/Eye/.test(material)) return mix('#ffe04d', '#ff9f2e', step(0.838, 0.832, p.y))
    if (/Mouth/.test(material)) return '#3a2f36'
    if (/AEnv01/.test(material)) return mix('#20262d', '#4b5863', step(0, 0.9, n.y))
    const wall = mix(WHITE, STONE, step(0.52, 0.56, p.y))
    if (/AEnv00/.test(material)) return mix(wall, '#c9ccd6', step(0.1, -0.7, n.y) * 0.6)
    if (/BEnvInc01/.test(material) || (/BEnvInc00/.test(material) && p.y < 0.13)) {
      const u = Math.abs(n.x) > 0.75 ? p.z : p.x
      const sky = mix(
        '#35c8ea',
        '#4660d8',
        step(0.1, 0.42, p.y) + (noise(p.x * 9, p.y * 9, p.z * 9) - 0.5) * 0.3,
      )
      return mix(sky, '#eef6fb', lines(u, p.y - 0.12, 0.062))
    }
    // Rows of windows up the tower
    if (p.y > 0.55 && p.y < 0.815 && Math.abs(p.x) > 0.008) {
      const floor = (((p.y - 0.55) / 0.038) % 1) + 0
      const room = ((Math.abs(p.x) / 0.0135) % 1) + 0
      if (floor > 0.25 && floor < 0.68 && room > 0.12) return '#56c4ea'
    }
    return wall
  },
}
