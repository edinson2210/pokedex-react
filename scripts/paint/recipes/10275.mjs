// Ogerpon with the cornerstone mask
import { ogerpon } from '../ogerpon.mjs'
import { mix, step } from '../paint.mjs'

export default ogerpon({
  file: 'pm1017_14_00',
  cloak: ['#5b6a76', '#333338', '#8d959b'],
  mask({ material, x, y, z, n }) {
    if (material === 'BodyDEnv00') return '#fbd968'
    if (material === 'BodyDEnv01') return '#f4fbfd'
    if (x > 0.108 && y > 0.5 && y < 0.625 && z > -0.13) return '#35d0ee'
    if (y < 0.5 && y > 0.455 && x < 0.11 && z > -0.1) return '#2b2c30'
    return mix('#959b9f', '#62686d', step(0.4, -0.7, n.y))
  },
})
