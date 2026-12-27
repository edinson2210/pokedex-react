import { readdirSync, readFileSync, statSync } from 'node:fs'
import { expect, it } from 'vitest'

const at = (path) => new URL(`../../${path}`, import.meta.url)
const json = (path) => JSON.parse(readFileSync(at(path), 'utf8'))
const book = json('public/data/forged-models.json')

it('has a light file for every recipe, and no other', () => {
  const ids = readdirSync(at('scripts/forge'))
    .filter((name) => /^\d+\.py$/.test(name))
    .map((name) => name.replace('.py', ''))
  const files = readdirSync(at('public/models/forged')).map((name) => name.replace('.glb', ''))
  expect(Object.keys(book).toSorted()).toEqual(ids.toSorted())
  expect(files.toSorted()).toEqual(ids.toSorted())
  for (const [id, { url, bytes }] of Object.entries(book)) {
    expect(url).toBe(`/models/forged/${id}.glb`)
    expect(statSync(at(`public${url}`)).size).toBe(bytes)
    expect(bytes).toBeLessThan(700_000)
  }
})

it('only makes who had no model', () => {
  const others = ['models', 'form-models', 'painted-models'].map((name) =>
    json(`public/data/${name}.json`),
  )
  for (const id of Object.keys(book)) {
    for (const other of others) expect(other[id], id).toBeUndefined()
  }
})
