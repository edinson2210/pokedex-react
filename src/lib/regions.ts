/** Region where each generation starts, by generation number minus one. */
export const REGIONS = [
  'Kanto',
  'Johto',
  'Hoenn',
  'Sinnoh',
  'Teselia',
  'Kalos',
  'Alola',
  'Galar',
  'Paldea',
] as const

export const regionName = (gen: number) => REGIONS[gen - 1] ?? `Generación ${gen}`
