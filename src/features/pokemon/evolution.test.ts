import { describe, expect, it } from 'vitest'
import type { EvolutionNode } from '../../data/types'
import { planEvolution } from './evolution'

const node = (id: number, to: EvolutionNode[] = [], how = [`a ${id}`]): EvolutionNode => ({
  id,
  how,
  to,
})
const ids = (root: EvolutionNode) => {
  const { trunk, branches } = planEvolution(root)
  return { trunk: trunk.map((s) => s.id), branches: branches.map((b) => b.map((s) => s.id)) }
}

describe('planEvolution', () => {
  it('leaves a single stage alone', () => {
    expect(ids(node(128))).toEqual({ trunk: [128], branches: [] })
  })
  it('puts a chain in a line, with how to reach each one', () => {
    expect(planEvolution(node(4, [node(5, [node(6)])], []))).toEqual({
      trunk: [
        { id: 4, how: [] },
        { id: 5, how: ['a 5'] },
        { id: 6, how: ['a 6'] },
      ],
      branches: [],
    })
  })
  it('opens branches from the first stage: Wurmple and Eevee', () => {
    expect(ids(node(265, [node(266, [node(267)]), node(268, [node(269)])]))).toEqual({
      trunk: [265],
      branches: [
        [266, 267],
        [268, 269],
      ],
    })
    const eevee = [134, 135, 136, 196, 197, 470, 471, 700]
    expect(
      ids(
        node(
          133,
          eevee.map((id) => node(id)),
        ),
      ).branches,
    ).toEqual(eevee.map((id) => [id]))
  })
  it('opens branches from the second stage: Gloom', () => {
    expect(ids(node(43, [node(44, [node(45), node(182)])]))).toEqual({
      trunk: [43, 44],
      branches: [[45], [182]],
    })
  })
})
