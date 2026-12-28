// From the text of a song to what each voice plays.
import type { Song } from './songs'

export interface Note {
  /** Beat of its bar where it starts, and beats that it lasts */
  at: number
  long: number
  /** As in MIDI: 69 is the A of 440 */
  key: number
  strong: number
}
export type Drum = 'hat' | 'snare' | 'kick'
export interface Hit {
  at: number
  drum: Drum
  strong: number
}
export interface Bar {
  melody: Note[]
  second: Note[]
  arpeggio: Note[]
  bass: Note[]
  drums: Hit[]
}

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const CHORDS: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  // Three voices are enough: the fifth is the one that nobody misses
  '7': [0, 4, 10],
  m7: [0, 3, 10],
}
/** From here up are the notes of the chords, and those of the bass */
const MIDDLE = 55
const DEEP = 36
const STRENGTH: Record<string, number> = { X: 1, x: 0.6 }
const LOUD: Record<Drum, number> = { hat: 0.55, snare: 0.75, kick: 0.9 }

function classOf(name: string): number {
  const shift = name.endsWith('#') ? 1 : name.endsWith('b') ? -1 : 0
  return (LETTERS[name[0]] + shift + 12) % 12
}
const keyOf = (note: string) => {
  const name = note.slice(0, -1)
  // Cb and B# would change of octave: no song has them
  return classOf(name) + 12 * (Number(note.at(-1)) + 1)
}
/** The first note of that class from a place on */
const from = (place: number, kind: number) => place + ((((kind - place) % 12) + 12) % 12)

export function readChord(text: string): { root: number; low: number; keys: number[] } {
  const [chord, under] = text.split('/')
  const [, name, kind] = /^([A-G][#b]?)(.*)$/.exec(chord) ?? []
  if (!name || !(kind in CHORDS)) throw new Error(`Chord ${text}`)
  const root = classOf(name)
  const keys = CHORDS[kind].map((step) => from(MIDDLE, root + step)).sort((a, b) => a - b)
  return { root, low: from(DEEP, under ? classOf(under) : root), keys }
}

export function readSong(song: Song): Bar[] {
  const lines = song.bars.trim().split('\n')
  return lines.map((line, index) => {
    const [head, tune] = line.split(' | ')
    const { root, low, keys } = readChord(head)
    const bar: Bar = { melody: [], second: [], arpeggio: [], bass: [], drums: [] }

    const words = tune.trim().split(/\s+/)
    let at = 0
    for (let i = 0; i < words.length; i += 2) {
      const long = Number(words[i + 1])
      if (words[i] !== '-') {
        const key = keyOf(words[i])
        bar.melody.push({ at, long: long * 0.93, key, strong: at % 2 === 0 ? 0.95 : 0.82 })
        // Under the long ones, the nearest of the chord at a third or more
        if (long >= 1 && index >= song.joins) {
          const under = keys
            .flatMap((one) => [one, one + 12, one + 24])
            .filter((one) => one >= key - 10 && one <= key - 3)
          if (under.length) {
            bar.second.push({ at, long: long * 0.9, key: Math.max(...under), strong: 0.6 })
          }
        }
      }
      at += long
    }
    if (at !== song.beats) throw new Error(`Bar ${index + 1} has ${at} beats: ${line}`)

    const steps = song.arpeggio[index < song.turns ? 0 : 1]
    for (let i = 0; i < steps.length; i++) {
      if (steps[i] === '.') continue
      const key = keys[Number(steps[i])]
      bar.arpeggio.push({ at: i / 2, long: 0.42, key, strong: i % 4 === 0 ? 0.7 : 0.5 })
    }
    const places: Record<string, number> = { r: low, f: from(low, root + 7), o: low + 12 }
    // The fifth of a chord whose bass is its fifth would be the same note
    if (places.f === low) places.f = from(low, root)
    for (let i = 0; i < song.bass.length; i++) {
      const key = places[song.bass[i]]
      if (key === undefined) continue
      const next = song.bass.slice(i + 1).search(/[^.]/)
      const long = (next < 0 ? song.bass.length - i : next + 1) / 2
      const strong = i === 0 ? 0.95 : 0.75
      bar.bass.push({ at: i / 2, long: Math.min(long * 0.88, 1.4), key, strong })
    }
    for (const drum of ['hat', 'snare', 'kick'] as const) {
      const steps = song[drum]
      for (let i = 0; i < steps.length; i++) {
        const strong = (STRENGTH[steps[i]] ?? 0) * LOUD[drum]
        if (strong) bar.drums.push({ at: (i * song.beats) / steps.length, drum, strong })
      }
    }
    // It announces that a part ends
    if (index % 8 === 7 && song.beats === 4 && song.snare.includes('X')) {
      for (const i of [0, 1, 2]) {
        bar.drums.push({ at: 3.25 + i / 4, drum: 'snare', strong: 0.4 + i * 0.13 })
      }
    }
    return bar
  })
}

/** Beats from the start of a bar, once its swing is counted */
export function swung(at: number, swing = 0): number {
  const whole = Math.floor(at)
  const part = at - whole
  const half = 0.5 + swing
  return whole + (part < 0.5 ? part * 2 * half : half + (part - 0.5) * 2 * (1 - half))
}
