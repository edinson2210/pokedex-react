import { expect, it } from 'vitest'
import index from '../../public/data/index.json'
import book from '../../public/data/said.json'

it('says each name with only what a Spanish voice reads', () => {
  const said: Record<string, string> = book
  const known = new Map(index.map(({ id, name }) => [String(id), name]))
  for (const [id, words] of Object.entries(said)) {
    expect(known.has(id)).toBe(true)
    expect(words).toMatch(/^[A-ZÁÉÍÓÚa-záéíóúüñ -]+$/)
  }
  expect([said[2], said[133], said[150], said[1000]]).toEqual([
    'Áivisor',
    'Ívi',
    'Miútu',
    'Góldengo',
  ])
})
