// Ogerpon with the wellspring mask
import { ogerpon } from '../ogerpon.mjs'
import { line, oval } from '../paint.mjs'

export default ogerpon({
  file: 'pm1017_12_00',
  cloak: ['#1f6fd0', '#3fb8ea', '#e8f1f8'],
  mask({ material, x, y }) {
    if (material === 'BodyDEnv') return '#bdeff5'
    if (Math.abs(y - 0.443) < 0.007 && x < 0.017) return '#27262b'
    if (
      line(
        x,
        y,
        [
          [0.022, 0.565],
          [0.04, 0.55],
          [0.062, 0.56],
        ],
        0.0045,
      ) > 0.5
    )
      return '#27262b'
    const face =
      oval(x, y, 0, 0.53, 0.088, 0.118) > 0.5 && y < 0.625 - (x < 0.03 ? (0.03 - x) * 1.6 : 0)
    if (face) return '#f6f9fb'
    return x > 0.13 && y > 0.52 ? '#43c1ee' : '#1f7be2'
  },
})
