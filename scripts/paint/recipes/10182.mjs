// Cramorant, gulping form: with an Arrokuda
import { cramorant } from '../cramorant.mjs'
import { mix, step } from '../paint.mjs'

export default cramorant({
  file: 'pm0845_12_00',
  prey: /Kawamasu1BodyA/,
  other: /Pikachu|Kawamasu1BodyB/,
  catches: (p) =>
    p.y < 0.17 ? '#e9dcc0' : Math.abs(((p.z * 14) % 1) + 0.5) < 0.12 ? '#4c382b' : '#8d6b4e',
  // Its fish lies along z: it goes across the beak
  place(p, n) {
    p.set((p.z + 0.195) * 1.25, 0.695 + (p.y - 0.185) * 1.25, 0.43 - p.x * 1.25)
    n.set(n.z, n.y, -n.x)
  },
})
