// Castform under the sun
import { mix, step } from '../paint.mjs'
import { face } from '../castform.mjs'

export default {
  file: 'pm0351_12_00',
  look: '0,0.5,0.2,0.4',
  // Its body is inside of a ball that cannot be seen through here: its face goes on it
  drop: ({ node }) => /Body[BC]Skin|HeadASkin/.test(node),
  size: ({ node }) => (/HeadB/.test(node) ? 1024 : 512),
  paint({ node, material }, p, n) {
    if (material === 'BodyADodo') return mix('#ffffff', '#d9dbe2', step(0.2, -0.9, n.y))
    const glow = mix('#f7962c', '#fdd25a', step(0.1, 1, n.z * 0.8 + n.y * 0.4))
    if (!/HeadB/.test(node)) return glow
    const sun = mix('#f9a63a', '#ee8420', step(0.2, -0.9, n.y))
    if (p.z < 0.05) return sun
    return face(sun, p, { at: 0.485, r: 0.198, face: '#f0501c', mask: '#fbd964' })
  },
}
