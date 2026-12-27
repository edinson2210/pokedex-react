// Melmetal gigamax
import { mix, noise, oval, step } from '../paint.mjs'

const metal = (p, n) => {
  // Liquid metal: painted reflections, because the app keeps every skin matte
  const sky = n.y * 0.5 + 0.5
  const band = step(0.42, 0.5, sky) * (1 - step(0.5, 0.62, sky))
  return mix(mix('#5d5c66', '#eceaf0', step(0.45, 0.95, sky)), '#33323b', band * 0.75)
}

export default {
  file: 'pm0809_81_00',
  // The puddles under it belong to one of its attacks
  cut: ({ material }, p) => material === 'BodyCEnv' && p.y < 0.2,
  pose: {
    turn: {
      LArm: [0, -22, -26],
      LForeArm: [0, -18, -24],
      RArm: [0, 22, 26],
      RForeArm: [0, 18, 24],
    },
  },
  paint({ material }, p, n) {
    if (/^BodyDVcoEnv00/.test(material)) return mix('#e6c04a', '#b98a22', step(0.2, -0.6, n.y))
    if (/BodyAVco/.test(material)) return mix('#8a7a74', '#5a4d4b', step(0.3, -0.7, n.y))
    if (/BodyDVco/.test(material)) {
      if (Math.abs(p.x) < 0.06) return p.z > 0 ? '#d6323c' : '#d9b340'
      return mix('#8a7a74', '#5a4d4b', step(0.3, -0.7, n.y))
    }
    if (/Eye/.test(material))
      return mix('#c4252f', '#ffb0a8', oval(p.x, p.y, -0.003, 0.869, 0.003, 0.003))
    const hex = Math.hypot(p.x, p.y - 0.865)
    if (/BodyCEnv/.test(material) && hex < 0.036 && n.z > 0.2)
      return mix('#17171c', '#c9a545', step(0.021, 0.0225, hex))
    return metal(p, n)
  },
}
