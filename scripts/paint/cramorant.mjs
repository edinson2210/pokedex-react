// Cramorant with what it has fished across its beak
import { eye, mix, step } from './paint.mjs'

const [BLUE, SHADE, BEAK, WHITE, FEET] = ['#2a7de0', '#1b5cb0', '#f6bb2e', '#f8f9fc', '#3f4b49']
/** It looks up: its head turns this much around its neck */
const UP = 0.62
const NECK = [0.6, 0.12]

export const cramorant = ({ file, prey, other, catches, place }) => ({
  file,
  look: '0,0.8,0.3,0.6',
  drop: ({ node }) => other.test(node),
  size: ({ material }) => (/Eye|BodyC/.test(material) ? 1024 : 512),
  paint({ node, material }, p, n) {
    if (prey.test(node)) return catches(p, n)
    if (material === 'BodyA04') return mix(WHITE, '#cfd5e4', step(0.1, -0.9, n.y))
    if (material === 'BodyA03') return FEET
    if (material === 'BodyA02') return '#8a3a2c'
    if (material === 'BodyA01') return mix(BEAK, '#d5941a', step(0, -0.9, n.y))
    if (material === 'Eye')
      return eye('#7fd64a', p.z, p.y, {
        at: [0.275, 0.752],
        pupil: [0.012, 0.0155, '#14301a'],
        light: [-0.004, 0.006, 0.0045],
      })
    return mix(BLUE, SHADE, step(0, -0.9, n.y))
  },
  move({ node }, p, n) {
    if (prey.test(node)) place(p, n)
    else if (!/Head/.test(node)) return
    const a = UP * step(0.46, 0.68, prey.test(node) ? 1 : p.y)
    const [y, z] = [p.y - NECK[0], p.z - NECK[1]]
    const [sin, cos] = [Math.sin(a), Math.cos(a)]
    p.y = NECK[0] + y * cos + z * sin
    p.z = NECK[1] + z * cos - y * sin
    const { y: ny, z: nz } = n
    n.y = ny * cos + nz * sin
    n.z = nz * cos - ny * sin
  },
})
