import { describe, expect, it } from 'vitest'
import { REGIONS } from '../../lib/regions'
import { readChord, readSong, swung } from './score'
import { REGION_SONGS, songOf } from './songs'
import type { Theme } from './songs'

const THEMES: Theme[] = [...REGIONS.map((_, index) => index + 1), 'game', 'home']

describe('the songs', () => {
  it('are one for each region', () => {
    expect(REGION_SONGS).toHaveLength(REGIONS.length)
    expect(new Set(THEMES.map((theme) => songOf(theme).bars)).size).toBe(THEMES.length)
  })

  it.each(THEMES)(
    '%s can be played: whole bars, steps that fit and notes that rest well',
    (theme) => {
      const song = songOf(theme)
      const bars = readSong(song)
      expect(bars.length % 4).toBe(0)
      for (const steps of [...song.arpeggio, song.bass]) expect(steps).toHaveLength(song.beats * 2)
      let long = 0
      let foreign = 0
      bars.forEach((bar, index) => {
        const chord = readChord(song.bars.trim().split('\n')[index].split(' | ')[0])
        const kinds = new Set([...chord.keys, chord.low, chord.root + 7].map((key) => key % 12))
        for (const { at, long: lasts, key } of bar.melody) {
          expect(key).toBeGreaterThanOrEqual(66)
          expect(key).toBeLessThanOrEqual(86)
          if (at % 2 !== 0 || lasts < 0.9) continue
          long++
          if (!kinds.has(key % 12)) foreign++
        }
        // Nobody plays two notes at once in one voice: each has a single wave
        for (const voice of [bar.melody, bar.second, bar.arpeggio, bar.bass]) {
          voice.forEach((note, i) => {
            const end = note.at + note.long
            expect(end).toBeLessThanOrEqual(voice[i + 1]?.at ?? song.beats)
          })
        }
      })
      // Sixths and sevenths, that Johto likes, but few
      expect(foreign / long).toBeLessThanOrEqual(0.2)
    },
  )
})

describe('readChord', () => {
  it('knows its notes and its bass', () => {
    expect(readChord('G')).toEqual({ root: 7, low: 43, keys: [55, 59, 62] })
    expect(readChord('D/F#').low).toBe(42)
    expect(
      readChord('Bbm')
        .keys.map((key) => key % 12)
        .sort((a, b) => a - b),
    ).toEqual([1, 5, 10])
    expect(() => readChord('Gdim')).toThrow('Chord Gdim')
  })
})

it('swung delays only the second half of the beat', () => {
  expect([0, 0.5, 1, 1.5].map((at) => swung(at, 0.1))).toEqual([0, 0.6, 1, 1.6])
  expect(swung(2.25)).toBe(2.25)
})
