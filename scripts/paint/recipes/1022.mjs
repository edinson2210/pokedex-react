// Iron Boulder
import { eye, mix, noise, step } from '../paint.mjs'

const [SILVER, STEEL, YELLOW, BLACK, ORANGE] = [
  '#d5d6da',
  '#a6a8ae',
  '#fdbb2d',
  '#332c2b',
  '#f2701c',
]

export default {
  file: 'pm1022_00_00',
  look: '0,0.6,0.3,0.7',
  // Its horns of light, short and long: these are the ones it has when it rests
  drop: ({ node }) => /Horn[BC]/.test(node),
  size: ({ material }) => (/Para|AEnv00/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    if (material === 'Eye')
      return eye('#28211f', p.z, p.y - (p.z - 0.32) * 0.7, {
        at: [0.322, 0.592],
        white: [0.013, 0.0095, '#ffd23a'],
        pupil: [0.0035, 0.007, '#28211f'],
      })
    if (material === 'BodyBPara')
      return mix(YELLOW, '#fff3c8', step(0.82, 0.87, noise(p.x * 30, p.y * 30, p.z * 30)))
    if (material === 'BodyAEnv01') return ORANGE
    if (material === 'BodyBEnv00') return mix(BLACK, '#4a4140', step(0.2, 1, n.y))
    if (material === 'BodyBEnv01') return mix(SILVER, STEEL, step(0.3, -0.6, n.y))
    if (material === 'BodyA') return /HeadSkin/.test(node) ? '#b9babf' : STEEL
    return mix(SILVER, STEEL, step(0.1, -0.9, n.y))
  },
}
