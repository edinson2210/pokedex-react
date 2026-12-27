import { describe, expect, it } from 'vitest'
import { checkBook, HEAVY, LIMIT, makeEntry, needsCopy, shinyDecision } from './book.mjs'
import { CDN } from './source.mjs'

describe('needsCopy', () => {
  it('copies only heavy or changed files', () => {
    expect(needsCopy({}, HEAVY)).toBe(false)
    expect(needsCopy({}, HEAVY + 1)).toBe(true)
    expect(needsCopy({ turn: 1, clip: 'idle', why: 'it looks aside', shiny: false }, 10)).toBe(
      false,
    )
    expect(needsCopy({ arms: 60 }, 10)).toBe(true)
    expect(needsCopy({ remove: ['Vine'] }, 10)).toBe(true)
  })
})

describe('shinyDecision', () => {
  it('repeats the decision, with its own changes', () => {
    expect(shinyDecision({ arms: 60, turn: 1 })).toEqual({ arms: 60, turn: 1 })
    expect(shinyDecision({ arms: 60, shiny: { arms: null, copy: true } })).toEqual({ copy: true })
  })

  it('gives its clip the name of the one of the normal file', () => {
    expect(shinyDecision({ clip: 'wait', shiny: { clip: 'idle' } })).toEqual({
      clip: 'idle',
      as: 'wait',
    })
  })
})

it('gives no entry to an excluded model, and opens nothing', async () => {
  const never = () => expect.unreachable()
  const files = { regular: { path: 'a.glb', size: 1 } }
  expect(await makeEntry(1, files, { exclude: 'broken' }, never, never)).toBeNull()
})

describe('checkBook', () => {
  const sizeOf = () => 20
  const local = { url: '/models/1.glb', bytes: 20 }

  it('accepts pinned addresses and files of this site', () => {
    const shiny = { url: `${CDN}models/opt/shiny/1.glb`, bytes: 5 }
    expect(checkBook({ 1: { ...local, shiny } }, sizeOf)).toEqual([])
  })

  it('tells every problem', () => {
    const problems = checkBook(
      {
        0: local,
        2: { url: '/models/2.glb', bytes: 21 },
        3: { url: 'https://example.com/3.glb', bytes: 1 },
        4: { ...local, shiny: { url: `${CDN}4.glb`, bytes: HEAVY + 1 } },
        5: { url: '/models/5.glb', bytes: LIMIT + 1 },
      },
      (url) => (url === '/models/5.glb' ? LIMIT + 1 : 20),
    )
    expect(problems).toEqual([
      '0 is not a species',
      '/models/2.glb does not have 21 bytes',
      'https://example.com/3.glb is not a known place',
      `${CDN}4.glb is too heavy`,
      '/models/5.glb is over the limit',
    ])
  })
})

describe('checkBook of the forms', () => {
  const forms = new Map([[10034, {}]])
  const sizeOf = () => 20

  it('accepts their folder, and the copy of a species', () => {
    const own = { url: '/models/forms/10034.glb', bytes: 20 }
    expect(checkBook({ 10034: own }, sizeOf, forms)).toEqual([])
    expect(checkBook({ 10034: { url: '/models/678.glb', bytes: 20 } }, sizeOf, forms)).toEqual([])
  })

  it('refuses what is not a form, and copies out of their place', () => {
    const book = {
      6: { url: '/models/6.glb', bytes: 20 },
      10034: { url: '/models/10034.glb', bytes: 20 },
    }
    expect(checkBook(book, sizeOf, forms)).toEqual([
      '6 is not a form',
      '/models/10034.glb is not a known place',
    ])
    expect(checkBook({ 6: { url: '/models/forms/10034.glb', bytes: 20 } }, sizeOf)).toEqual([
      '/models/forms/10034.glb is not a known place',
    ])
  })
})
