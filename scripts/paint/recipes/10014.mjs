// Castform in the rain
import { mix, step } from '../paint.mjs'
import { face } from '../castform.mjs'

export default {
  file: 'pm0351_13_00',
  look: '0,0.45,0.2,0.4',
  drop: ({ node }) => /Body[AB]Skin|HeadASkin/.test(node),
  size: ({ node }) => (/HeadB/.test(node) ? 1024 : 512),
  paint({ node }, p, n) {
    if (!/HeadB/.test(node)) return mix('#b9bcc3', '#8d919b', step(0.2, -0.9, n.y))
    const drop = mix(mix('#3f9fe8', '#5cc6fb', step(0.25, 0.6, p.y)), '#a5e6ff', step(0.75, 1, p.y))
    if (p.z < 0.05) return drop
    return face(drop, p, { at: 0.42, r: 0.178, face: '#1770d4', mask: '#d4effc' })
  },
}
