import { describe, expect, it } from 'vitest'
import { gitHash, inParallel, listModels } from './source.mjs'

const file = (path, type = 'blob') => ({ type, path: `models/opt/${path}`, size: 10, sha: path })

describe('listModels', () => {
  it('joins the normal and the shiny file of each species, in order', () => {
    const models = listModels([file('regular/25.glb'), file('shiny/25.glb'), file('regular/4.glb')])
    expect([...models.keys()]).toEqual([4, 25])
    expect(models.get(25).shiny.path).toBe('models/opt/shiny/25.glb')
    expect(models.get(4)).toEqual({
      regular: { path: 'models/opt/regular/4.glb', size: 10, sha: 'regular/4.glb' },
    })
  })

  it('uses the male only when there is no file for both sexes', () => {
    const models = listModels([
      file('regular/521-F.glb'),
      file('regular/521-M.glb'),
      file('regular/25.glb'),
      file('regular/25-M.glb'),
    ])
    expect(models.get(521).regular.path).toBe('models/opt/regular/521-M.glb')
    expect(models.get(25).regular.path).toBe('models/opt/regular/25.glb')
  })

  it('leaves out other forms, other files, unknown numbers and a shiny file on its own', () => {
    const others = [
      'mega/6.glb',
      'regular/1026.glb',
      'regular/0.glb',
      'regular/6.json',
      'shiny/7.glb',
    ]
    expect(
      listModels([...others.map((path) => file(path)), file('regular/9.glb', 'tree')]).size,
    ).toBe(0)
  })
})

it('hashes a file as git does', () => {
  expect(gitHash(Buffer.from('hello\n'))).toBe('ce013625030ba8dba906f756967f9e9ca394464a')
})

it('gives the results in order, with no more work at a time than asked', async () => {
  let running = 0
  let most = 0
  const results = await inParallel([3, 1, 2], 2, async (wait) => {
    most = Math.max(most, ++running)
    await new Promise((done) => setTimeout(done, wait))
    running--
    return wait * 10
  })
  expect(results).toEqual([30, 10, 20])
  expect(most).toBe(2)
})
