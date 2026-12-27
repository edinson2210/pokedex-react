// Cramorant, gorging form: with a Pikachu
import { cramorant } from '../cramorant.mjs'
import { mix, step } from '../paint.mjs'

export default cramorant({
  file: 'pm0845_13_00',
  prey: /Pikachu/,
  other: /Kawamasu/,
  catches(p, n) {
    if (
      p.z < -0.29 &&
      n.z < -0.1 &&
      Math.abs(p.x) < 0.12 &&
      (Math.abs(p.y - 0.36) < 0.022 || Math.abs(p.y - 0.27) < 0.022)
    )
      return '#8a4b22'
    if (p.y > 0.5 && p.z > -0.3) return '#2b2623'
    return mix('#fbdc2c', '#d9ac12', step(0, -0.9, n.y))
  },
  // It hangs from the beak, with its tail to a side
  place(p, n) {
    p.set((p.z + 0.2) * 0.8, 0.7 + (p.y - 0.4) * 0.8, 0.42 - p.x * 0.8)
    n.set(n.z, n.y, -n.x)
  },
})
