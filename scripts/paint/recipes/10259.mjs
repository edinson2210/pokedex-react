// Tatsugiri, stretchy form
import { tatsugiri } from '../tatsugiri.mjs'

export default tatsugiri({
  file: 'pm0978_13_00',
  skin: '#f9d926',
  shade: '#dcb512',
  tips: false,
  lid: (_, v) => v > 0.036,
})
