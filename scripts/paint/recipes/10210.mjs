// Cinderace gigamax
import { mix, noise, oval, step } from '../paint.mjs'

const WHITE = '#fbf8f6'

function ball(p, n) {
  const flame = noise(p.x * 13, p.y * 9, p.z * 13)
  const high = step(0.36, 0.56, p.y + flame * 0.1)
  let color = mix('#f0641c', '#ffc62e', step(0.02, 0.28, p.y + flame * 0.1))
  color = mix(color, mix('#ff8a1e', '#ffe25a', flame), high * 0.85)
  color = mix(color, '#f45a1a', step(0.485, 0.54, p.y))
  // Its eyes and mouth of fire
  if (p.z > 0) {
    const eye = oval(Math.abs(p.x), p.y, 0.092, 0.262, 0.037, 0.058, 0.006)
    const mouth = oval(p.x, p.y, 0, 0.215, 0.018, 0.012, 0.005)
    color = mix(color, '#ffe98a', oval(Math.abs(p.x), p.y, 0.092, 0.262, 0.052, 0.075, 0.016))
    color = mix(color, '#ffffff', Math.max(eye, mouth))
  }
  return color
}

export default {
  file: 'pm0815_81_00',
  // Sheets for moving flames: without their film they are just panes
  drop: ({ material }) => material === 'BodyD',
  unwrap: ({ material }) => material === 'BodyC',
  glow: ({ material }) => material === 'BodyC',
  size: ({ material }) => (material === 'BodyC' ? 1024 : 512),
  paint({ material, node }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'BodyC') return ball(p, n)
    if (material === 'BodyA05') return mix('#e2362c', '#ff9a2e', step(0.77, 0.8, p.y))
    if (material === 'BodyA04' || material === 'BodyA03') return '#f4b63c'
    if (material === 'Eye') {
      const white = oval(x, p.y, 0.0105, 0.7255, 0.0045, 0.0052, 0.0006)
      let color = mix(WHITE, '#e23a34', oval(x, p.y, 0.0105, 0.7255, 0.0045, 0.0055, 0.0006))
      color = mix(color, '#2a1416', oval(x, p.y, 0.0095, 0.7255, 0.0022, 0.0038, 0.0005))
      return white > 0 ? color : WHITE
    }
    if (material === 'BodyA01') return /BodyASkin/.test(node) ? '#e0382f' : '#2d3a6a'
    if (material === 'BodyA02')
      return p.y > 0.66 ? '#2d3a6a' : mix('#3a3a44', '#e0382f', step(0.555, 0.56, p.y))
    if (/AVco00/.test(material)) return '#ffd54a'
    if (material === 'BodyA00' && x > 0.17) {
      // The long ears end in feathers with a warm edge
      return mix(
        WHITE,
        '#ffd9a0',
        step(0.9, 1, noise(p.x * 40, p.y * 40, 2) + step(0.93, 1, p.y) * 0.4) * 0.6,
      )
    }
    return WHITE
  },
}
