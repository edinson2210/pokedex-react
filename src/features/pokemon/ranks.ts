/** Percentage of the values that are lower. Rounded down, so 100 means all of them. */
export function share(value: number, values: number[]): number {
  return Math.floor((values.filter((other) => other < value).length / values.length) * 100)
}

/** Where a value stands, by how many go over it. */
export function standing(value: number, values: number[]): string {
  const above = values.filter((other) => other > value).length
  const all = `de los ${values.length}`
  if (above === 0) return `Ninguno ${all} lo supera.`
  const only = above <= values.length / 4 ? 'Solo ' : ''
  return `${only}${above} ${all} lo ${above === 1 ? 'supera' : 'superan'}.`
}

/** How many values fall in each step. The last one also takes everything over `max`. */
export function distribution(values: number[], step: number, max: number): number[] {
  const counts = Array<number>(max / step).fill(0)
  for (const value of values) counts[Math.min(counts.length - 1, Math.floor(value / step))]++
  return counts
}
