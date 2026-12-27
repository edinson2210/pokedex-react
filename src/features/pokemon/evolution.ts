import type { EvolutionNode } from '../../data/types'

export interface EvolutionStep {
  id: number
  how: string[]
}

export interface EvolutionPlan {
  /** Stages before the paths split, or all of them when they never do */
  trunk: EvolutionStep[]
  /** One line of stages for each path. No species splits twice. */
  branches: EvolutionStep[][]
}

function line(node: EvolutionNode): { steps: EvolutionStep[]; split: EvolutionNode[] } {
  const steps: EvolutionStep[] = []
  let at = node
  for (;;) {
    steps.push({ id: at.id, how: at.how })
    if (at.to.length !== 1) return { steps, split: at.to }
    at = at.to[0]
  }
}

export function planEvolution(root: EvolutionNode): EvolutionPlan {
  const { steps, split } = line(root)
  return { trunk: steps, branches: split.map((node) => line(node).steps) }
}
