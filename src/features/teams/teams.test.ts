import { describe, expect, it, vi } from 'vitest'
import { cleanName, createTeams, freeName } from './teams'

const KEY = 'pokedex-teams'
const RESCUE = 'pokedex-teams-rescue'
const none = null

function memory(content: Record<string, string> = {}) {
  const items = new Map(Object.entries(content))
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}
type Memory = ReturnType<typeof memory>
const stored = (storage: Memory) =>
  JSON.parse(storage.items.get(KEY)!) as { v: number; teams: { id: string; name: string }[] }
const full = () => {
  throw new DOMException('Full', 'QuotaExceededError')
}
const names = (teams: ReturnType<typeof createTeams>) => teams.read().teams.map(({ name }) => name)

describe('teams', () => {
  it('starts empty and well', () => {
    expect(createTeams(memory).read()).toEqual({ teams: [], trouble: null, damaged: 0 })
  })

  it('keeps each team with its name and six places, for the next visit', () => {
    const storage = memory()
    const teams = createTeams(() => storage)
    const id = teams.add('Los de Juan', ['pikachu', 'charizard-gmax'])
    teams.change(id, { name: 'Los rayos' })
    const later = createTeams(() => storage).read().teams
    expect(later).toEqual([
      { id, name: 'Los rayos', members: ['pikachu', 'charizard-gmax', none, none, none, none] },
    ])
    expect(stored(storage).v).toBe(1)
  })

  it('gives a new state for each change, and tells it', () => {
    const teams = createTeams(memory)
    const told = vi.fn()
    const leave = teams.subscribe(told)
    const before = teams.read()
    const id = teams.add('Uno', ['ditto', 'ditto'])
    expect(teams.read()).not.toBe(before)
    expect(told).toHaveBeenCalledTimes(1)
    leave()
    teams.change(id, { name: 'Dos' })
    expect(told).toHaveBeenCalledTimes(1)
  })

  it('brings back one that was deleted, to its place', () => {
    const storage = memory()
    const teams = createTeams(() => storage)
    teams.add('Uno', ['mew'])
    const two = teams.add('Dos', ['ditto'])
    teams.add('Tres', ['abra'])
    const before = teams.read().teams
    const back = teams.remove(two)
    expect(names(teams)).toEqual(['Uno', 'Tres'])
    expect(stored(storage).teams).toHaveLength(2)
    back()
    expect(teams.read().teams).toEqual(before)
    expect(createTeams(() => storage).read().teams).toEqual(before)
  })

  it('works without storage, and says so', () => {
    const teams = createTeams(() => {
      throw new DOMException('Denied', 'SecurityError')
    })
    const id = teams.add('Uno', ['mew'])
    teams.change(id, { members: ['mew', 'mewtwo'] })
    expect(teams.read().trouble).toBe('unsaved')
    expect(teams.read().teams[0].members.slice(0, 2)).toEqual(['mew', 'mewtwo'])
  })

  it('goes on when the storage is full, and saves all of it when there is room again', () => {
    const storage = memory()
    const teams = createTeams(() => storage)
    teams.add('Uno', ['mew'])
    const { setItem } = storage
    storage.setItem = full
    teams.add('Dos', ['ditto'])
    expect(names(teams)).toEqual(['Uno', 'Dos'])
    expect(teams.read().trouble).toBe('unsaved')
    // Another tab writes in the meantime: nothing of here is lost
    teams.sync()
    expect(names(teams)).toEqual(['Uno', 'Dos'])
    storage.setItem = setItem
    teams.add('Tres', ['abra'])
    expect(teams.read().trouble).toBe(null)
    expect(stored(storage).teams.map(({ name }) => name)).toEqual(['Uno', 'Dos', 'Tres'])
  })

  it('never loses what another tab did', () => {
    const storage = memory()
    const here = createTeams(() => storage)
    const there = createTeams(() => storage)
    const one = here.add('Uno', ['mew'])
    // It has not been told yet
    there.add('Dos', ['ditto'])
    here.change(one, { name: 'Uno nuevo' })
    expect(stored(storage).teams.map(({ name }) => name)).toEqual(['Uno nuevo', 'Dos'])
    there.sync()
    expect(names(there)).toEqual(['Uno nuevo', 'Dos'])
    there.remove(one)
    here.sync()
    expect(names(here)).toEqual(['Dos'])
    const told = vi.fn()
    here.subscribe(told)
    here.sync()
    expect(told).not.toHaveBeenCalled()
  })

  it('shows the good ones beside a damaged one, and never throws that one away', () => {
    const broken = [{ id: 7 }, 'hello', null, { id: 'b', name: 'B', members: 'pikachu' }]
    const good = { id: 'a', name: 'A', members: ['mew', 3, null, 'agumon', 'x', 'y', 'z'] }
    const storage = memory({
      [KEY]: JSON.stringify({ v: 1, teams: [broken[0], good, ...broken.slice(1)] }),
    })
    const teams = createTeams(() => storage)
    expect(teams.read().damaged).toBe(4)
    expect(teams.read().teams).toEqual([
      { id: 'a', name: 'A', members: ['mew', null, null, 'agumon', 'x', 'y'] },
    ])
    teams.change('a', { name: 'AA' })
    for (const one of broken) expect(stored(storage).teams).toContainEqual(one)
    expect(createTeams(() => storage).read().damaged).toBe(4)
  })

  it('takes two with the same number for one good and one damaged', () => {
    const one = { id: 'a', name: 'A', members: ['mew'] }
    const storage = memory({ [KEY]: JSON.stringify({ v: 1, teams: [one, { ...one, name: 'B' }] }) })
    const { teams, damaged } = createTeams(() => storage).read()
    expect([teams.length, damaged]).toEqual([1, 1])
  })

  it.each(['{"v":1,"teams":[', 'null', '[1]', '{"v":1,"teams":7}'])(
    'puts aside what cannot be read before writing over it: %s',
    (broken) => {
      const storage = memory({ [KEY]: broken })
      const teams = createTeams(() => storage)
      expect(teams.read()).toEqual({ teams: [], trouble: 'lost', damaged: 0 })
      teams.add('Uno', ['mew'])
      expect(storage.items.get(RESCUE)).toBe(broken)
      expect(stored(storage).teams).toHaveLength(1)
    },
  )

  it('never writes over the teams of a newer version', () => {
    const newer = '{"v":2,"teams":{"a":{}}}'
    const storage = memory({ [KEY]: newer })
    const teams = createTeams(() => storage)
    expect(teams.read().trouble).toBe('newer')
    teams.add('Uno', ['mew'])
    expect(names(teams)).toEqual(['Uno'])
    expect(storage.items.get(KEY)).toBe(newer)
  })
})

describe('names', () => {
  it('are short plain text', () => {
    expect(cleanName('  Los   de\n Juan ')).toBe('Los de Juan')
    expect(cleanName('a\u202eb\u0000c\ufffd')).toBe('abc')
    expect([...cleanName('🔥'.repeat(80))]).toHaveLength(24)
    expect(cleanName('<b>Yo</b>')).toBe('<b>Yo</b>')
  })
  it('that nobody has yet', () => {
    expect(freeName([])).toBe('Mi equipo')
    expect(freeName(['Mi equipo', 'Mi equipo 2'])).toBe('Mi equipo 3')
  })
})
