import { describe, expect, it } from 'vitest'
import { modelFor } from './pictures'

const book = {
  6: { url: '6.glb', bytes: 1, shiny: { url: '6-shiny.glb', bytes: 2 } },
  10034: { url: 'x.glb', bytes: 3, clip: 'idle', shiny: { url: 'x-shiny.glb', bytes: 4 } },
  10202: { url: 'giant.glb', bytes: 5 },
}

describe('modelFor', () => {
  it('gives a form its own model, never the one of its species', () => {
    expect(modelFor(book, 10034, false)?.url).toBe('x.glb')
    expect(modelFor(book, 10278, false)).toBeNull()
  })

  it('gives the shiny one only when it exists', () => {
    expect(modelFor(book, 10034, true)).toMatchObject({
      url: 'x-shiny.glb',
      bytes: 4,
      clip: 'idle',
    })
    expect(modelFor(book, 10202, true)).toBeNull()
  })
})
