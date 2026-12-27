// Numbers of the games said in plain Spanish.
import type { DexEntry } from '../../data/types'

export const STAT_NAMES = [
  'PS',
  'Ataque',
  'Defensa',
  'Ataque especial',
  'Defensa especial',
  'Velocidad',
] as const

const decimal = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 })
export const number = (value: number) => decimal.format(value)
export const metres = (value: number) => `${number(value)} m`
/** The data uses 0 for the weights nobody knows */
export const kilos = (value: number) => (value ? `${number(value)} kg` : 'Desconocido')

const list = new Intl.ListFormat('es', { type: 'conjunction' })

/** `female` is a percentage, always a multiple of 12,5. */
export function sexWords(female: number | null): string {
  if (female === null) return 'No tiene sexo'
  if (female === 0) return 'Siempre es macho'
  if (female === 100) return 'Siempre es hembra'
  if (female === 50) return 'Mitad hembras, mitad machos'
  return female < 50
    ? `1 de cada ${100 / female} es hembra`
    : `1 de cada ${100 / (100 - female)} es macho`
}

/**
 * How hard it is to catch with a plain ball at full health, by the formula in use since X and Y:
 * four shakes of (rate / 3 / 255) ^ (3 / 16) each.
 */
export function captureWords(rate: number): { title: string; tries: number } {
  const chance = (Math.max(1, rate / 3) / 255) ** 0.75
  const title =
    rate >= 200
      ? 'Muy fácil de atrapar'
      : rate >= 150
        ? 'Fácil de atrapar'
        : rate >= 90
          ? 'Ni fácil ni difícil'
          : rate > 25
            ? 'Difícil de atrapar'
            : 'Dificilísimo de atrapar'
  return { title, tries: Math.round(1 / chance) }
}

/** Experience to reach level 100, by the Spanish name of the growth. */
const EXPERIENCE: Record<string, number> = {
  Errático: 600_000,
  Rápido: 800_000,
  Medio: 1_000_000,
  Parabólico: 1_059_860,
  Lento: 1_250_000,
  Fluctuante: 1_640_000,
}
export const experienceFor = (growth: string) => EXPERIENCE[growth]

export function effortWords(effort: DexEntry['stats']): string | null {
  const given = effort.flatMap((points, index) => {
    const name = STAT_NAMES[index]
    return points ? `${points} en ${index ? name.toLowerCase() : name}` : []
  })
  return given.length ? list.format(given) : null
}
