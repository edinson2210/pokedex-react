// Flapple gigamax. Appletun shares its look in the games.
import { mix, noise, oval, step } from '../paint.mjs'

const APPLE = '#b01f3c'
const SKIN = '#f3c391'
const SYRUP = '#f0a23c'

export default {
  file: 'pm0841_81_00',
  // Drops in the air that belong to a movement
  cut: ({ material }, p) => /BIncVco/.test(material) && Math.hypot(p.x + 0.035, p.z) > 0.335,
  pose: { turn: { Tail1: [26, 0, 0], Tail3: [14, 0, 0], Tail5: [14, 0, 0], Tail7: [12, 0, 0] } },
  size: ({ material }) => (/A01Inc|BInc/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    const around = Math.atan2(p.x + 0.035, p.z)
    if (/BIncVco/.test(material)) {
      const shine = step(0.62, 0.75, noise(p.x * 17, p.y * 17, p.z * 17)) * 0.5
      return mix(
        mix(SYRUP, '#d97c22', step(0, -0.8, n.y)),
        '#ffe3a0',
        shine + step(0.6, 1, n.y) * 0.25,
      )
    }
    if (/A01Inc/.test(material)) {
      // Red apple whose peel ends in long peaks
      const peak = Math.abs((((around / Math.PI) * 5 + 20) % 1) * 2 - 1)
      const end = 0.29 + peak * 0.13
      let color = mix(SKIN, APPLE, step(end - 0.004, end + 0.004, p.y))
      const turn = (((around / Math.PI) * 5 + 20.5) % 1) - 0.5
      color = mix(color, SKIN, oval(Math.abs(turn), p.y, 0.09, 0.455, 0.035, 0.022, 0.004))
      return mix(color, '#7d1028', step(0.45, 0.6, p.y) * 0.5)
    }
    if (material === 'Eye' || material === 'BodyA04') {
      const x = Math.abs(p.x + 0.035)
      if (material === 'BodyA04') return '#f6cf3e'
      let color = mix('#f6cf3e', '#ffffff', oval(x, p.y, 0.038, 0.95, 0.015, 0.022))
      color = mix(color, '#d8303a', oval(x, p.y, 0.038, 0.95, 0.0095, 0.014))
      return mix(color, '#2a1016', oval(x, p.y, 0.038, 0.95, 0.004, 0.0075))
    }
    if (/A03Inc/.test(material))
      return n.y < -0.3 ? '#6c1024' : mix(APPLE, '#d1405a', step(0.4, 1, n.y) * 0.5)
    if (material === 'BodyA00') return /BodySkin/.test(node) ? '#7a1230' : '#ef6a86'
    if (material === 'BodyA02' && p.z < -0.08 && p.y < 0.4)
      return mix('#e9d63c', '#bcae24', step(0.1, -0.7, n.y))
    return mix(SKIN, '#fbe3c4', step(0.66, 0.74, p.y) * 0.4)
  },
}
