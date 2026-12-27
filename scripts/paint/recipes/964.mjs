// Palafin, zero form: like Finizen, with a pink mark under its fins
import finizen from './963.mjs'

export default {
  ...finizen,
  file: 'pm0964_11_00',
  paint(part, p, n) {
    const mark =
      /BodySkin/.test(part.node) && Math.abs(p.x) > 0.33 && Math.abs(p.x) < 0.43 && n.y < -0.2
    return mark ? '#d96f97' : finizen.paint(part, p, n)
  },
}
