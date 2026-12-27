// Grimmsnarl gigamax
import { mix, noise, oval, step } from '../paint.mjs'

const NIGHT = '#35305e'
const LILAC = '#8b7aa2'

export default {
  file: 'pm0861_81_00',
  pose: {
    turn: {
      LArm: [0, -14, -48],
      RArm: [0, 14, 48],
      LForeArm: [0, -30, -12],
      RForeArm: [0, 30, 12],
    },
  },
  size: ({ material }) => (/Body00|BodyEnv/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const strand = noise(p.x * 70, p.y * 12, p.z * 70)
    const hair = mix(NIGHT, '#50478a', strand * 0.8)
    if (/Eye/.test(material)) return '#ff3d6e'
    if (material === 'BodyVco01') return '#e0367c'
    if (material === 'Body03') return mix('#f0a7c0', '#c7547f', step(0.83, 0.8, p.y))
    if (material === 'BodyVco02')
      return mix('#8f86a8', '#2a2546', oval(Math.abs(p.x), p.y, 0.01, 0.792, 0.007, 0.006, 0.002))
    if (material === 'BodyEnv') {
      // Drills of hair around its feet
      const turn =
        (((p.y * 9 + Math.atan2(p.x - Math.sign(p.x) * 0.045, p.z) / (2 * Math.PI)) % 1) + 1) % 1
      return mix(hair, LILAC, step(0.4, 0.5, Math.abs(turn - 0.5)) * 0.7)
    }
    if (material === 'Body01') return mix(hair, LILAC, step(0.255, 0.285, Math.abs(p.x)))
    if (material === 'BodyVco00' || material === 'Body02')
      return mix(LILAC, '#5f5380', step(0.2, 0.85, strand))
    return mix(hair, '#6f6494', step(0.2, 1, n.z) * 0.35)
  },
}
