// Urshifu gigamax, rapid strike
import { droop, step } from '../paint.mjs'
import { urshifu } from '../urshifu.mjs'

export default urshifu({
  file: 'pm0892_82_00',
  body: '#2748c8',
  dark: '#17257c',
  hair: '#2a4bcf',
  tip: '#141d5c',
  eye: [0.031, 0.915, 1.35],
  more: {
    tip: (p) => step(0.7, 1, Math.abs(p.x)) * 0.8,
    muzzle: 0.893,
    belt: 0.5,
    move({ material }, p, n) {
      // Two ribbons that stick out like a propeller: they fall at its sides
      if (material === 'BodyB02') droop(p, n, { from: 0.1, level: 0.935, radius: 0.42, back: 0.3 })
    },
  },
})
