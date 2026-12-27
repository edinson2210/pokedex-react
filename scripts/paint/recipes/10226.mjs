// Urshifu gigamax, single strike
import { step } from '../paint.mjs'
import { urshifu } from '../urshifu.mjs'

export default urshifu({
  file: 'pm0892_81_00',
  body: '#c02630',
  dark: '#6f1638',
  hair: '#9c2136',
  tip: '#231a26',
  eye: [0.021, 0.647, 1],
  more: { tip: (p) => step(0.74, 0.92, p.y), muzzle: 0.633, belt: 0.36 },
})
