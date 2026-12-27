// Eternatus, eternamax
import { mix, noise, roll, step } from '../paint.mjs'

const [NIGHT, BLUE, PINK, HOT] = ['#2b2450', '#3b3f86', '#f4537f', '#c81f4f']
/** The middle of its spiral, and of its hand */
const X = -0.33

export default {
  file: 'pm0890_81_00',
  look: '-0.33,0.3,1.1,0.8',
  // Two of its bones come out straight, as if they were undone
  cut: (_, p) =>
    Math.hypot(p.x - X, p.z + 0.35) > 0.86 &&
    !(Math.abs(p.x - X) < 0.42 && p.z > 0.3 && p.y < 0.52),
  size: () => 1024,
  paint({ material }, p, n) {
    if (/^BodyC/.test(material) && material !== 'BodyCEnv')
      return material === 'BodyCInc01' ? '#ffffff' : '#ff8fb0'
    if (material === 'BodyCEnv') return HOT
    const cloud = noise(p.x * 16, p.y * 16, p.z * 16)
    if (/BInc/.test(material)) {
      const flesh = mix(PINK, '#ffa3bb', step(0.45, 0.75, cloud))
      return mix(flesh, HOT, step(0, -0.9, n.y) * 0.6)
    }
    const bone = mix(NIGHT, BLUE, step(0.1, 0.9, n.y * 0.6 + n.z * 0.4))
    return cloud > 0.72 ? HOT : bone
  },
  // Its spiral stands behind its hand, as in its picture
  move(_, p, n) {
    roll(p, n, { from: 0.62, level: 0.32, radius: 0.55, turn: 1.05 })
  },
}
