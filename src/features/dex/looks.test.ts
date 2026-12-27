import { describe, expect, it } from 'vitest'
import { countSeen, lookOf, showsNames } from './looks'
import { EMPTY_QUERY } from './query'

describe('how each species looks in the list', () => {
  const seen = new Set([4, 152])

  it('is a silhouette until it is registered', () => {
    expect(lookOf(4, { seen, all: false })).toBe('registered')
    expect(lookOf(5, { seen, all: false })).toBe('unknown')
  })

  it('keeps telling them apart when all are in colour', () => {
    expect(lookOf(4, { seen, all: true })).toBe('registered')
    expect(lookOf(5, { seen, all: true })).toBe('shown')
  })

  it('counts the registered ones of some entries', () => {
    expect(countSeen([{ id: 1 }, { id: 4 }, { id: 5 }], seen)).toBe(1)
  })
})

describe('names of the ones not registered', () => {
  const query = (part: object) => ({ ...EMPTY_QUERY, ...part })

  it('stay unknown in the plain list and when looking for a number', () => {
    expect(showsNames(EMPTY_QUERY)).toBe(false)
    expect(showsNames(query({ text: '  ' }))).toBe(false)
    expect(showsNames(query({ text: '#6' }))).toBe(false)
    expect(showsNames(query({ text: ' N.º 006 ' }))).toBe(false)
    expect(showsNames(query({ types: ['fire'] }))).toBe(false)
  })

  it('are told when looking for a name or in the order of the names', () => {
    expect(showsNames(query({ text: 'char' }))).toBe(true)
    expect(showsNames(query({ sort: 'name' }))).toBe(true)
  })
})
