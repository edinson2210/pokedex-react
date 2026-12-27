// What the game says. Always kind: small children play.
import { ROUNDS } from './game'

const PRAISE = ['¡Muy bien!', '¡Sí!', '¡Exacto!', '¡Bien ahí!', '¡Eso!']

/** By round, so that it does not change while it is on screen */
export const praise = (round: number) => PRAISE[round % PRAISE.length]

export const inARow = (count: number) => `${count} ${count === 1 ? 'seguido' : 'seguidos'}`

/** Something true and nice about any result */
export function finalWords(right: number): string {
  if (right === ROUNDS) return '¡Los reconociste a todos!'
  if (right >= 8) return '¡Qué buen ojo!'
  if (right >= 5) return '¡Muy buena partida!'
  if (right >= 1) return '¡Bien jugado! Algunos eran difíciles.'
  return 'Te tocaron difíciles. ¡Ahora ya los conocés!'
}
