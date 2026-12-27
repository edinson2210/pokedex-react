// What the comparator says. Only what the data knows: heights come with one decimal, so that a big
// number of times is never exact.
import { number } from '../pokemon/words'

export interface Measured {
  name: string
  /** Metres */
  height: number
  /** Kilograms, 0 when nobody knows */
  weight: number
  /** The height is its length, from end to end */
  long: boolean
}

const many = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })
const list = new Intl.ListFormat('es', { type: 'conjunction' })

export const length = (metres: number) =>
  metres < 0.995 ? `${Math.round(metres * 100)} cm` : `${number(metres)} m`

/** From here on, how many times is a rough number */
const ROUGH = 10

/** 36, 750, 1000: with two figures at most once it is over a hundred */
function rough(times: number): number {
  const step = times >= 1000 ? 100 : times >= 100 ? 10 : 1
  return Math.round(times / step) * step
}

/** How to say it after "mide" or "pesa", with whom it is compared to */
function timesWords(times: number, verb: string, other: string): string {
  const near = (wanted: number) => Math.abs(times / wanted - 1) < 0.015
  const as = `lo que ${verb} ${other}`
  if (times >= ROUGH) return `unas ${many.format(rough(times))} veces ${as}`
  if (times < 1.6) return `una vez y media ${as}`
  if (times < 1.85) return `más de una vez y media ${as}`
  for (const [wanted, name] of [
    [2, 'el doble'],
    [3, 'el triple'],
  ] as const) {
    if (near(wanted)) return `${name} que ${other}`
    if (times < wanted) return `casi ${name} que ${other}`
    if (times < wanted + 0.3) return `más ${name.replace('el ', 'del ')} que ${other}`
    if (times < wanted + 0.65) return `${wanted} veces y media ${as}`
  }
  const half = Math.round(times * 2) / 2
  const whole = Math.floor(half)
  const said = `${whole} veces${half > whole ? ' y media' : ''}`
  return `${near(half) ? '' : 'unas '}${said} ${as}`
}

/** Under this, the difference says more than the times */
const TIMES = 1.45

const inOrder = (a: Measured, b: Measured) => (a.height > b.height ? [a, b] : [b, a])
const isSame = (a: Measured, b: Measured) => a.name === b.name
const apart = (a: number, b: number) => Math.round(Math.abs(a - b) * 10) / 10

export interface SizeWords {
  /** One sentence, without its full stop */
  verdict: string
  /** How many of the small one make the big one */
  pile: string | null
  /** That a number is of its length */
  note: string | null
}

export function sizeWords(a: Measured, b: Measured): SizeWords {
  const [big, small] = inOrder(a, b)
  const times = big.height / small.height
  const long = isSame(a, b) ? [a].filter((one) => one.long) : [a, b].filter((one) => one.long)
  const names = list.format(long.map(({ name }) => name))
  return {
    verdict: verdictOf(a, b),
    pile: times < 1.95 ? null : pileOf(big, small, times),
    note: !long.length
      ? null
      : `La Pokédex da una sola medida. ${
          long.length > 1 ? `Las de ${names} son` : `La de ${names} es`
        } de largo, de punta a punta.`,
  }
}

function verdictOf(a: Measured, b: Measured): string {
  if (isSame(a, b)) return `Son dos ${a.name}: miden lo mismo`
  if (a.height === b.height) return `${a.name} y ${b.name} miden lo mismo`
  const [big, small] = inOrder(a, b)
  const times = big.height / small.height
  if (times < TIMES) {
    return `${big.name} le saca ${length(apart(big.height, small.height))} a ${small.name}`
  }
  return `${big.name} mide ${timesWords(times, 'mide', small.name)}`
}

function pileOf(big: Measured, small: Measured, times: number): string {
  const count = rough(times)
  const exact = times < ROUGH && Math.abs(times - count) < 0.02
  const how = small.long ? 'puestos en fila' : 'uno arriba del otro'
  const goal =
    big.long || small.long
      ? `para igualar ${big.long ? 'el largo' : 'la altura'} de ${big.name}`
      : `para llegar tan alto como ${big.name}`
  return `Hacen falta ${exact ? '' : 'unos '}${many.format(count)} ${small.name}, ${how}, ${goal}.`
}

/** While the camera is beside it, without its full stop */
export const introduce = ({ name, height, long }: Measured) =>
  `Este es ${name}. Mide ${length(height)}${long ? ' de largo' : ''}`

interface Thing {
  from: number
  to: number
  name: string
}
/** Things that measure that, for real. Metres. */
const TALL: Thing[] = [
  { from: 0.3, to: 0.3, name: 'una regla de la escuela' },
  { from: 0.7, to: 0.8, name: 'una mesa' },
  { from: 1, to: 1, name: 'una guitarra' },
  { from: 1.2, to: 1.2, name: 'un chico de 7 años' },
  { from: 1.6, to: 1.8, name: 'una persona grande' },
  { from: 2, to: 2.1, name: 'una puerta' },
  { from: 2.4, to: 2.5, name: 'un arco de fútbol' },
  { from: 3, to: 3.1, name: 'un aro de básquet' },
  { from: 4.8, to: 5.5, name: 'una jirafa' },
]
const LONG: Thing[] = [
  { from: 0.3, to: 0.3, name: 'una regla de la escuela' },
  { from: 1, to: 1, name: 'una guitarra' },
  { from: 1.7, to: 1.8, name: 'una bicicleta' },
  { from: 4, to: 4.6, name: 'un auto' },
  { from: 11.5, to: 12.5, name: 'un colectivo' },
  { from: 13, to: 15.5, name: 'una ballena jorobada' },
]
/** Metres of a floor of a building, and how many it needs to be one */
const FLOOR = { metres: 3, least: 3 }

const thingIn = (things: Thing[], size: number) =>
  things.find(({ from, to }) => size > from - 0.01 && size < to + 0.01)?.name ?? null

/** Something as tall, or as long, that a child has seen. Null when there is nothing true to say. */
export function thingAsTall({ height, long }: Measured): string | null {
  const thing = thingIn(long ? LONG : TALL, height)
  if (thing || long) return thing
  const floors = Math.round(height / FLOOR.metres)
  return height > 8 && floors >= FLOOR.least ? `un edificio de ${floors} pisos` : null
}

/** Kilograms */
const HEAVY: Thing[] = [
  { from: 0.1, to: 0.2, name: 'una manzana' },
  { from: 1, to: 1.1, name: 'una botella de agua de un litro' },
  { from: 4, to: 5, name: 'un gato' },
  { from: 21, to: 25, name: 'un chico de 7 años' },
  { from: 60, to: 80, name: 'una persona grande' },
  { from: 400, to: 550, name: 'un caballo' },
  { from: 900, to: 1100, name: 'un auto chico' },
]
export const thingAsHeavy = (weight: number) => thingIn(HEAVY, weight)

export function weightWords(a: Measured, b: Measured): string {
  const unknown = [a, b].filter(({ weight }) => !weight)
  if (unknown.length > 1) return 'Nadie sabe cuánto pesa ninguno de los dos.'
  if (unknown.length) {
    return `Nadie sabe cuánto pesa ${unknown[0].name}, así que no se puede comparar.`
  }
  if (a.weight === b.weight) return 'Pesan lo mismo.'
  const [big, small] = a.weight > b.weight ? [a, b] : [b, a]
  const times = big.weight / small.weight
  if (times < TIMES) {
    return `${big.name} pesa ${number(apart(big.weight, small.weight))} kg más que ${small.name}.`
  }
  return `${big.name} pesa ${timesWords(times, 'pesa', small.name)}.`
}

/** Who wins in more of the six */
export function statWords(a: string, first: number[], b: string, second: number[]): string {
  const count = first.length
  const wins = first.filter((value, i) => value > second[i]).length
  const losses = first.filter((value, i) => value < second[i]).length
  const ties = count - wins - losses
  if (ties === count) return 'Tienen las mismas estadísticas.'
  const also = ties === 1 ? ' Empatan en 1.' : ties ? ` Empatan en ${ties}.` : ''
  if (wins === losses) return `Están parejos: cada uno gana en ${wins}.${also}`
  const [best, most, other, least] = wins > losses ? [a, wins, b, losses] : [b, losses, a, wins]
  if (most === count) return `${best} gana en las ${count}.`
  if (!least) {
    const rest = ties === 1 ? 'la otra' : `las otras ${ties}`
    return `${best} gana en ${most} de las ${count} y empatan en ${rest}.`
  }
  return `${best} gana en ${most} y ${other} en ${least}.${also}`
}
