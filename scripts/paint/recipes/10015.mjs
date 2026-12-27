// Castform in the snow
import { mix, step } from '../paint.mjs'
import { face } from '../castform.mjs'

export default {
  file: 'pm0351_14_00',
  look: '0,0.6,0.2,0.4',
  drop: ({ node }) => /BodyBSkin|HeadASkin/.test(node),
  // The cloud opens before its face
  cut: ({ node }, p) => /HeadB/.test(node) && p.z > 0.02 && Math.abs(p.x) < 0.25,
  size: ({ material }) => (material === 'BodyANon' ? 1024 : 512),
  paint({ node }, p, n) {
    if (/Head/.test(node)) return mix('#cfeaea', '#8fbcc2', step(0.4, -0.8, n.y))
    return face('#9c94dc', p, { at: 0.575, r: 0.205, face: '#8d83dc', mask: '#dfe6f8' })
  },
}
