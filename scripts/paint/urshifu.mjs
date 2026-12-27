// Both gigamax forms of Urshifu wear the same drawings, with other colours and other hair
import { mix, noise, oval, step } from './paint.mjs'

const FUR = '#f3eff0'

export const urshifu = ({ file, body, dark, hair, tip, eye, more }) => ({
  file,
  size: ({ material }) => (/A00|Eye|A01/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      const [u, v, k] = eye
      let color = mix('#b9812f', '#8d5a20', step(0, 0.03 * k, Math.abs(p.y - v)))
      const open = p.y < v + 0.011 * k - (0.036 * k - x) * 0.35 ? 1 : 0
      color = mix(color, '#ffffff', oval(x, p.y, u, v, 0.0105 * k, 0.012 * k, 0.001) * open)
      return mix(
        color,
        '#1c1214',
        oval(x, p.y, u - 0.002 * k, v, 0.0032 * k, 0.0048 * k, 0.001) * open,
      )
    }
    if (material === 'BodyB03') return mix('#e3bd45', '#b98d24', step(0.1, -0.7, n.y))
    if (material === 'BodyB02') return mix(hair, tip, more.tip(p))
    if (material === 'BodyBInc01')
      return p.y < more.muzzle ? '#c99a4b' : mix(tip, hair, step(0.4, -0.4, n.z))
    if (material === 'BodyBInc00') return '#f7f7f7'
    if (material === 'BodyB00') return mix(FUR, '#d9c6cb', 0.7)
    if (/BodyA01|BodyA02|BodyB01/.test(material))
      return mix(body, dark, step(more.belt + 0.03, more.belt - 0.12, p.y) * (x < 0.09 ? 0.7 : 0))
    if (material === 'BodyB04') return mix(body, dark, noise(p.x * 20, 1, p.z * 20) * 0.4)
    return mix(FUR, '#d8d0d8', step(0.1, -0.9, n.y) * 0.6)
  },
  move: more.move,
})
