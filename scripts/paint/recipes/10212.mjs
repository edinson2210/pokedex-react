// Corviknight gigamax
import { line, mix, noise, oval, step } from '../paint.mjs'

const NIGHT = '#23244a'
const RED = '#f2485a'
/** Light between the feathers: from, to and half its width, on one wing */
const LIGHTS = [
  [[0.62, 0.935], [1.38, 0.945], 0.028],
  [[0.62, 0.84], [0.86, 0.85], 0.024],
  [[1.02, 0.82], [1.42, 0.795], 0.024],
  [[0.6, 0.755], [0.86, 0.745], 0.022],
  [[0.98, 0.7], [1.26, 0.64], 0.022],
  [[0.58, 0.66], [0.76, 0.63], 0.02],
  [[0.86, 0.585], [1.08, 0.5], 0.02],
  [[0.6, 0.555], [0.78, 0.45], 0.018],
]

export default {
  file: 'pm0823_81_00',
  // The little birds that follow it lie in a row on the floor
  cut: ({ material }, p) => /BodyBEnv/.test(material) && p.y < 0.1,
  size: ({ material }) => (material === 'BodyB' ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      const pupil = oval(x, p.y, 0.067, 0.816, 0.006, 0.009, 0.002)
      return mix('#ff3b4e', '#ffe1e4', pupil)
    }
    if (/BodyBEnv/.test(material)) return mix(RED, NIGHT, step(0.12, 0.05, n.y + 0.5))
    if (material === 'BodyB' && x > 0.4) {
      const light = Math.max(
        ...LIGHTS.map(([a, b, wide]) => line(x, p.y, [a, b], wide * 0.8, 0.008)),
      )
      return mix(NIGHT, RED, light)
    }
    if (material === 'BodyA01') return mix('#54566a', '#2c2e48', step(0.06, 0.02, p.y))
    if (/AEnv/.test(material)) return mix('#34396e', '#4d58a0', step(0, 1, n.y))
    return mix(NIGHT, '#3a3d70', noise(p.x * 16, p.y * 10, p.z * 16) * 0.6)
  },
}
