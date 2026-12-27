// Tatsugiri, droopy form
import { tatsugiri } from '../tatsugiri.mjs'

export default tatsugiri({
  file: 'pm0978_12_00',
  skin: '#f4386a',
  shade: '#d32355',
  tips: true,
  lid: (u, v) => v > 0.052 - u * 0.5,
})
