import { describe, expect, it } from 'vitest'
import type { DexEntry, DexForm } from '../../data/types'
import { formsLead, shortList, starsFirst } from './forms'

const form = (id: number, slug: string) => ({ id, slug }) as DexForm
const entry = { id: 25 } as DexEntry
const caps = [1, 2, 3, 4, 5, 6].map((n) => form(10080 + n, `pikachu-cap-${n}`))
const giant = form(10199, 'pikachu-gmax')
const model = { url: '', bytes: 1 }

describe('forms of the first screen', () => {
  it('puts first the megas and gigamax, then the ones in 3D, and keeps the rest in order', () => {
    const order = starsFirst([...caps, giant], { 10083: model })
    expect(order.map(({ id }) => id)).toEqual([10199, 10083, 10081, 10082, 10084, 10085, 10086])
  })

  it('shows all of them while they fit', () => {
    expect(shortList(caps.slice(0, 5), {}, null)).toMatchObject({ more: 0 })
    expect(shortList(caps.slice(0, 5), {}, null).shown).toHaveLength(5)
  })

  it('counts the ones that do not fit, and never leaves the chosen one out', () => {
    const { shown, more } = shortList([...caps, giant], {}, null)
    expect([shown.length, more]).toEqual([4, 3])
    const chosen = shortList([...caps, giant], {}, caps[5])
    expect(chosen.shown).toContain(caps[5])
    expect(chosen.shown).toContain(giant)
    expect(chosen.more).toBe(3)
  })
})

describe('what is said of their models', () => {
  it('is true for all, some or none, and silent without the book', () => {
    const two = caps.slice(0, 2)
    const all = { 25: model, 10081: model, 10082: model }
    expect(formsLead(two, entry, all)).toContain('Todas están en 3D')
    expect(formsLead(two, entry, { 25: model })).toContain('Las que dicen 3D')
    expect(formsLead(two, entry, {})).toContain('No tienen modelo 3D')
    expect(formsLead(two, entry, null)).not.toContain('3D')
  })
})
