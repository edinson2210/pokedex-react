// Diancie
import { eye, line, mix, noise, step } from '../paint.mjs'

const LILAC = '#aba7c6'

export default {
  file: 'pm0719_00_00',
  look: '0,0.75,0.1,0.42',
  size: ({ material }) => (/Eye|Mouth|Dia/.test(material) ? 1024 : 512),
  paint({ material }, p, n) {
    const x = Math.abs(p.x)
    if (material === 'Eye') {
      return eye(LILAC, x, p.y, {
        at: [0.051, 0.737],
        white: [0.026, 0.0315, '#ea1f2f'],
        iris: [0.0105, 0.0195, '#ffffff', -0.002, 0.003],
        edge: [0.0045, '#3a3350'],
      })
    }
    if (material === 'Mouth')
      return mix(
        LILAC,
        '#4a4362',
        line(
          x,
          p.y,
          [
            [0, 0.7],
            [0.011, 0.7015],
            [0.017, 0.705],
          ],
          0.0014,
          0.0006,
        ),
      )
    if (material === 'BodyDiaVco') {
      // Facets: each one catches the light in its own way
      const light = noise(n.x * 6 + 9, n.y * 6 + 9, n.z * 6 + 9)
      return mix(
        mix('#f678bd', '#fcb6dc', step(0.25, 0.6, light)),
        '#fff0f8',
        step(0.62, 0.78, light),
      )
    }
    if (material === 'BodyADesukarn') return '#f3e2a4'
    if (material === 'BodyAInc01') return mix('#ffffff', '#dcd8ea', step(0.1, -0.9, n.y))
    return mix(LILAC, '#8b86ac', step(0.2, -0.8, n.y))
  },
}
