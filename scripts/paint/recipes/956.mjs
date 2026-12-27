// Espathra
import { mix, oval, step } from '../paint.mjs'

const [ORANGE, YELLOW, WHITE, PURPLE] = ['#fba63e', '#fbe535', '#fafafa', '#b094e6']

export default {
  file: 'pm0956_00_00',
  look: '0,1.25,0.35,0.5',
  // Its neck lies straight in the file: here it rises in an S
  pose: {
    whole: true,
    turn: {
      neck_01: [6, 0, 0],
      neck_02: [-22, 0, 0],
      neck_03: [-30, 0, 0],
      neck_04: [-30, 0, 0],
      neck_05: [-20, 0, 0],
      neck_06: [-4, 0, 0],
      neck_07: [10, 0, 0],
    },
  },
  size: () => 1024,
  paint({ node, material }, p, n) {
    if (material === 'Eye')
      return mix('#7fe3f2', '#1c8fb0', oval(p.z, p.y, 0.705, 0.548, 0.011, 0.011, 0.002))
    if (/HeadSkin/.test(node)) {
      if (material === 'BodyA02') return WHITE
      if (material === 'Mouth') return '#e38ad0'
      if (p.z > 0.595) return PURPLE
      return Math.floor((p.z - 0.05) / 0.078) % 2 ? ORANGE : PURPLE
    }
    if (material === 'BodyA00') return Math.floor((p.y + 0.02) / 0.075) % 2 ? WHITE : PURPLE
    if (material === 'BodyA01' || material === 'BodyA03') return WHITE
    if (material === 'BodyA02') return n.z > 0.1 ? YELLOW : mix(WHITE, YELLOW, step(0.55, 0.7, p.y))
    // Layers of feathers: orange, yellow and white
    const far = -p.z + (0.8 - p.y) * 0.55 + Math.max(0, Math.abs(p.x) - 0.25) * 0.4
    return far < 0.4 ? mix(ORANGE, '#e58a24', step(0, -0.9, n.y)) : far < 0.62 ? YELLOW : WHITE
  },
}
