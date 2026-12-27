import { describe, expect, it } from 'vitest'
import type { DexEntry } from '../../data/types'
import { sharedAddress, sharedTeam } from './address'

const [entries] = Object.values(
  import.meta.glob<DexEntry[]>('../../../public/data/index.json', {
    eager: true,
    import: 'default',
  }),
)
const open = (address: string) => sharedTeam(entries, new URL(address, 'https://site').searchParams)

describe('the link of a team', () => {
  it('is short, can be read, and brings the same team', () => {
    const address = sharedAddress({
      name: 'Los rayos',
      members: ['pikachu', null, 'charizard-gmax', 'pikachu', null, null],
    })
    expect(address).toBe('/equipo?son=pikachu.charizard-gmax.pikachu&nombre=Los+rayos')
    expect(open(address)).toEqual({
      name: 'Los rayos',
      members: ['pikachu', 'charizard-gmax', 'pikachu', null, null, null],
      left: 0,
    })
  })

  it.each([
    'Ñandú & cía',
    '100%',
    'a=b#c?d',
    '🔥 fuego',
    '<img src=x onerror=alert(1)>'.slice(0, 24),
  ])('keeps the name "%s"', (name) => {
    expect(open(sharedAddress({ name, members: ['mew'] })).name).toBe(name)
  })

  it('gives what can be understood', () => {
    expect(open('/equipo?son=agumon.PIKACHU.143.<script>..mew,ditto&nombre=')).toEqual({
      name: 'Equipo compartido',
      members: ['pikachu', 'snorlax', 'mew', 'ditto', null, null],
      left: 2,
    })
    expect(open('/equipo').members).toEqual([null, null, null, null, null, null])
    expect(open('/equipo?son=%E0%A4%A&nombre=%E0%A4%A').name).toBe('%A')
  })

  it('has a limit', () => {
    const long = open(`/equipo?son=${'mew.'.repeat(50_000)}&nombre=${'x'.repeat(90_000)}`)
    expect(long.members).toEqual(Array(6).fill('mew'))
    expect(long.name).toHaveLength(24)
  })
})
