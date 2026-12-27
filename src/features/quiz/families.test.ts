import { describe, expect, it } from 'vitest'
import type { DexDetail, EvolutionNode } from '../../data/types'
import { FAMILIES, familyOf } from './families'

const files = import.meta.glob<DexDetail>('../../../public/data/p/*.json', {
  import: 'default',
  eager: true,
})

const members = (node: EvolutionNode): number[] => [node.id, ...node.to.flatMap(members)]
function write(ids: number[]): string {
  const runs: [number, number][] = []
  for (const id of ids) {
    const run = runs.at(-1)
    if (run?.[1] === id - 1) run[1] = id
    else runs.push([id, id])
  }
  return runs.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join('+')
}

describe('families', () => {
  it('are the ones of the data', () => {
    const families = new Map<number, number[]>()
    for (const { evolution } of Object.values(files)) {
      const ids = members(evolution).sort((a, b) => a - b)
      if (ids.length > 1) families.set(ids[0], ids)
    }
    const right = [...families.values()].sort((a, b) => a[0] - b[0]).map(write)
    expect(FAMILIES.trim().split(/\s+/).join(' ')).toBe(right.join(' '))
  })

  it('knows relatives that were found regions later, and who has none', () => {
    expect(familyOf(172)).toBe(familyOf(26))
    expect(familyOf(700)).toBe(familyOf(133))
    expect(familyOf(29)).not.toBe(familyOf(32))
    expect(familyOf(150)).toBe(150)
  })
})
