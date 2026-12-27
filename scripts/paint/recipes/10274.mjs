// Ogerpon with the hearthflame mask
import { ogerpon } from '../ogerpon.mjs'
import { mix, step } from '../paint.mjs'

export default ogerpon({
  file: 'pm1017_13_00',
  cloak: ['#d43a26', '#8f1d1f', '#e9c343'],
  mask({ material, x, y, z, n }) {
    if (material === 'BodyDEnv') return '#ffffff'
    if (y < 0.485 && y > 0.45 && x < 0.062 && z > -0.1) return '#35c6e8'
    if (x > 0.155 || (y > 0.66 && x > 0.06 && z < -0.135)) return '#f0be3e'
    return mix('#e23a26', '#a81f17', step(0.3, -0.7, n.y))
  },
})
