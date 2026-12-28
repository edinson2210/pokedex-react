// The music, all of it original, in the manner of the walks of old portable consoles. Each line is
// a bar: its chord, and its melody as pairs of note and beats, with - for a silence.

export interface Song {
  /** Beats of a minute */
  tempo: number
  /** Beats of a bar */
  beats: 3 | 4
  /** Share of the wave of the melody that is up: thin at 0.125, round at 0.5 */
  duty: number
  /** How late the second half of a beat comes, in beats */
  swing?: number
  /** Notes of the chord by half beats, from 0. The second one is for the last part. */
  arpeggio: [string, string]
  /** By half beats: root, fifth, octave */
  bass: string
  /** The bar in equal steps: strong X, soft x */
  hat: string
  snare: string
  kick: string
  /** Bar where the second voice comes in, and bar where the last part starts */
  joins: number
  turns: number
  bars: string
}

const kanto: Song = {
  tempo: 112,
  beats: 4,
  duty: 0.25,
  arpeggio: ['01210121', '02120212'],
  bass: 'r.f.r.f.',
  hat: 'XxXxXxXx',
  snare: '..X...X.',
  kick: 'X...X...',
  joins: 8,
  turns: 16,
  bars: `
G | D5 1 B4 .5 D5 .5 G5 1.5 F#5 .5
D/F# | E5 .5 F#5 .5 D5 2 A4 1
Em | B4 1 G4 .5 B4 .5 E5 1.5 D5 .5
Bm | D5 .5 B4 .5 F#4 2 - 1
C | E5 1 C5 .5 E5 .5 G5 1.5 E5 .5
G/B | D5 .5 E5 .5 D5 1 B4 1 G4 1
Am | A4 1 B4 .5 C5 .5 E5 1 D5 .5 C5 .5
D | B4 .5 A4 2 - .5 D5 .5 E5 .5
G | D5 1 B4 .5 D5 .5 G5 1.5 F#5 .5
D/F# | E5 .5 F#5 .5 A5 1 F#5 1 D5 1
Em | E5 1 G5 .5 F#5 .5 E5 1.5 D5 .5
Bm | B4 .5 D5 .5 F#5 2 E5 .5 D5 .5
C | E5 1 G5 1 A5 1 G5 1
D | F#5 1 E5 .5 D5 .5 F#5 1 A5 1
G | G5 3 D5 .5 B4 .5
G | G4 2 - 1 D5 .5 D#5 .5
C | E5 2 G5 1 E5 1
D | F#5 1.5 E5 .5 D5 2
Bm | D5 1 F#5 1 B5 2
Em | A5 .5 G5 .5 E5 3
C | C5 1 D5 1 E5 1 G5 1
D | A5 1.5 G5 .5 F#5 1 D5 1
G | B4 1 D5 1 G5 2
G7 | F5 1 D5 1 B4 1 G4 1
C | E5 1.5 G5 .5 C6 2
D | B5 .5 A5 .5 F#5 1 D5 2
Bm | D5 1 F#5 1 A5 1 B5 1
E | G#5 2 E5 1 B4 1
Am | C5 1 E5 1 A5 1.5 G5 .5
Cm | G5 1 Eb5 1 C5 1 D5 1
G/D | D5 1.5 B4 .5 G4 1 B4 1
D | A4 1 D5 .5 E5 .5 F#5 1 A5 1`,
}

/** Calm, of old towers and red leaves */
const johto: Song = {
  tempo: 94,
  beats: 4,
  duty: 0.5,
  arpeggio: ['0.1.2.1.', '01210121'],
  bass: 'r...f...',
  hat: 'x.x.x.x.',
  snare: '......x.',
  kick: 'X.......',
  joins: 8,
  turns: 16,
  bars: `
D | F#5 1.5 E5 .5 D5 1 B4 1
Bm | A4 1 B4 .5 D5 .5 F#5 2
G | D5 1 B4 .5 A4 .5 B4 1 D5 1
A | E5 3 - 1
D/F# | F#5 1.5 B5 .5 A5 2
G | F#5 .5 E5 .5 D5 1 B4 1 D5 1
Em | E5 1 F#5 .5 E5 .5 D5 1 B4 1
A | A4 3 - 1
D | F#5 1.5 E5 .5 D5 1 B4 1
Bm | D5 1 E5 .5 F#5 .5 B5 2
G | B5 1 A5 .5 F#5 .5 E5 1 D5 1
A | E5 1.5 F#5 .5 E5 2
Bm | D5 1 F#5 1 B5 1.5 A5 .5
G | B5 1 A5 .5 F#5 .5 E5 1 D5 1
A | E5 .5 F#5 .5 E5 1 C#5 1 A4 1
D | D5 3 - 1
Bm | B5 2 A5 1 F#5 1
F#m | A5 1.5 F#5 .5 E5 1 C#5 1
G | D5 1 E5 .5 F#5 .5 G5 1 B5 1
D | A5 3 - 1
Em | G5 1 F#5 .5 E5 .5 G5 1 B5 1
F#m | A5 1 F#5 .5 E5 .5 F#5 2
G | E5 .5 F#5 .5 D5 1 B4 1 G5 1
A | E5 2 - .5 C#5 .5 D5 .5 E5 .5`,
}

/** Sun, sea and adventure */
const hoenn: Song = {
  tempo: 126,
  beats: 4,
  duty: 0.25,
  arpeggio: ['0.12.012', '01201201'],
  bass: 'r..fr.o.',
  hat: 'x.X.x.X.x.X.x.X.',
  snare: '....X.......X..x',
  kick: 'X.....x.X.......',
  joins: 8,
  turns: 16,
  bars: `
F | C5 .5 F5 1 A5 .5 G5 1 F5 1
Bb | D5 .5 F5 1 Bb5 .5 A5 1 F5 1
C | G5 1.5 E5 .5 C5 1 E5 1
F | F5 1 A4 .5 C5 .5 F5 2
Dm | A5 .5 F5 1 D5 .5 F5 1 A5 1
Bb | Bb5 1 A5 .5 G5 .5 F5 1 D5 1
Gm | G5 1 Bb5 .5 A5 .5 G5 1 F5 1
C | E5 1 G5 1 C5 2
F | C5 .5 F5 1 A5 .5 G5 1 F5 1
Bb | D5 .5 F5 1 Bb5 .5 C6 1 Bb5 1
C | G5 1.5 A5 .5 Bb5 1 G5 1
Am | C6 1 A5 .5 G5 .5 E5 2
Dm | F5 .5 D5 1 A5 .5 G5 1 F5 1
Bb | D5 1 F5 .5 G5 .5 Bb5 1 A5 1
C | G5 .5 E5 .5 F5 .5 G5 .5 C6 1 Bb5 1
F | A5 1.5 G5 .5 F5 2
Bb | D5 2 F5 1 Bb5 1
C | A5 .5 G5 .5 E5 1 C5 2
Am | C5 1 E5 1 A5 1.5 G5 .5
Dm | F5 2 D5 1 A4 1
Gm | Bb4 1 D5 1 G5 1.5 F5 .5
C7 | E5 1 G5 1 Bb5 2
A | A5 1.5 G5 .5 E5 1 C#5 1
Dm | D5 2 - 1 F5 .5 G5 .5
Bb | F5 1 D5 .5 F5 .5 Bb5 1 A5 1
Bbm | F5 1 Db5 .5 F5 .5 Bb5 1 Ab5 1
C | G5 2 E5 1 G5 1
C7 | C6 1 Bb5 1 G5 1 E5 1`,
}

/** Snow outside, and a piano somewhere */
const sinnoh: Song = {
  tempo: 104,
  beats: 4,
  duty: 0.25,
  swing: 0.12,
  arpeggio: ['.1.2.1.2', '02120212'],
  bass: 'r..rf...',
  hat: 'X.xXX.xX',
  snare: '..X...X.',
  kick: 'X..x....',
  joins: 8,
  turns: 16,
  bars: `
Am7 | E5 1 G5 .5 A5 1.5 G5 .5 E5 .5
F | C5 1 E5 .5 F5 .5 A5 2
G | D5 1 B4 .5 D5 .5 G5 1.5 F5 .5
Em7 | E5 3 - 1
F | A4 .5 C5 .5 F5 1 E5 1 C5 1
G | D5 1 G5 .5 F5 .5 D5 2
Am7 | E5 1 C5 .5 B4 .5 A4 2
E | B4 2 G#4 1 B4 1
Am7 | E5 1 G5 .5 A5 1.5 B5 .5 C6 .5
F | A5 1 G5 .5 F5 .5 C5 2
G | D5 1 G5 .5 A5 .5 B5 1 D6 1
C | C6 1.5 B5 .5 G5 2
Dm7 | A5 1 F5 .5 D5 .5 F5 1 A5 1
E | G#5 1 B5 1 E5 2
Am7 | A5 1.5 E5 .5 C5 1 B4 1
Am | A4 3 - 1
F | C6 2 A5 1 F5 1
G | B5 1.5 A5 .5 G5 1 D5 1
Em7 | G5 1 B5 .5 A5 .5 G5 1 E5 1
Am7 | A5 3 - 1
F | F5 1 A5 .5 G5 .5 F5 1 C5 1
G | D5 1 F5 .5 G5 .5 B5 2
Bb | D5 1 F5 1 Bb5 1 A5 1
E7 | G#5 2 - .5 E5 .5 D5 .5 B4 .5`,
}

/** A big city that does not sleep */
const teselia: Song = {
  tempo: 132,
  beats: 4,
  duty: 0.125,
  arpeggio: ['01210121', '02120212'],
  bass: 'rr.rr.fo',
  hat: 'XxxxXxxxXxxxXxxx',
  snare: '....X..x....X...',
  kick: 'X..x..x.X.x.....',
  joins: 8,
  turns: 16,
  bars: `
Em | B4 .5 E5 .5 F#5 .5 G5 1 F#5 .5 E5 1
C | C5 .5 E5 .5 G5 1 F#5 .5 E5 .5 G5 1
D | A5 1 F#5 .5 D5 .5 F#5 1 A5 1
Bm | B5 1 F#5 .5 D5 .5 B4 2
Em | B4 .5 E5 .5 F#5 .5 G5 1 A5 .5 B5 1
C | G5 .5 E5 .5 C5 1 E5 1 G5 1
Am | A5 1 G5 .5 E5 .5 C5 1 E5 1
B | D#5 1 F#5 1 B5 2
Em | E5 1 B5 1.5 A5 .5 G5 .5 F#5 .5
C | G5 1 E5 .5 G5 .5 C6 1 B5 1
D | A5 1.5 F#5 .5 D5 1 A5 1
G | B5 1 D5 .5 G5 .5 B5 2
Am | C6 1 A5 .5 G5 .5 E5 1 A5 1
C | G5 1 E5 .5 C5 .5 E5 1 G5 1
D | F#5 .5 G5 .5 A5 1 F#5 1 D5 1
Em | E5 3 - 1
G | D5 2 B5 1 A5 1
D | F#5 1.5 G5 .5 A5 2
Em | G5 1 E5 .5 F#5 .5 G5 1 B5 1
Bm | F#5 3 - 1
C | E5 1 G5 .5 A5 .5 G5 1 E5 1
D | F#5 1 A5 .5 B5 .5 A5 1 F#5 1
Am | E5 1 A5 1 C6 1 A5 1
B | B5 1.5 A5 .5 F#5 1 D#5 1`,
}

/** A waltz in a café */
const kalos: Song = {
  tempo: 144,
  beats: 3,
  duty: 0.5,
  arpeggio: ['..1.2.', '0.1.2.'],
  bass: 'r.....',
  hat: '..x.x.',
  snare: '......',
  kick: 'X.....',
  joins: 8,
  turns: 16,
  bars: `
C | G4 1 C5 1 E5 1
C | G5 2 E5 1
Am | A5 1.5 G5 .5 E5 1
Am | C5 2 E5 1
F | F5 1 A5 1 C6 1
F | A5 2 F5 1
G | D5 1 G5 1 F5 1
G | D5 3
C | E5 1 G5 1 C6 1
E | B5 2 G#5 1
Am | A5 1.5 B5 .5 C6 1
Am | A5 2 E5 1
Dm | F5 1 A5 1 D5 1
G7 | G5 1 F5 1 D5 1
C | C5 3
C | - 1 C5 1 E5 1
Am | A5 2 E5 1
Am | C6 1 B5 1 A5 1
E | G#5 2 E5 1
E | B5 1 A5 1 G#5 1
Dm | F5 2 A5 1
Am | E5 2 A5 1
E | B4 1 E5 1 G#5 1
Am | A5 3
F | C6 2 A5 1
G | B5 2 G5 1
Em | G5 1 B5 1 E5 1
Am | A5 2 E5 1
F | F5 1 E5 1 C5 1
Fm | Ab5 2 F5 1
G | G5 1 D5 1 F5 1
G7 | D5 1 B4 1 G4 1`,
}

/** A small guitar on the beach */
const alola: Song = {
  tempo: 108,
  beats: 4,
  duty: 0.5,
  swing: 0.14,
  arpeggio: ['.2.1.2.1', '.20.120.'],
  bass: 'r.f.r.o.',
  hat: '.X.X.X.X',
  snare: '......x.',
  kick: 'X...X...',
  joins: 8,
  turns: 16,
  bars: `
C | G5 1 E5 .5 G5 .5 A5 1 G5 1
C | E5 .5 D5 .5 C5 1 G4 1 C5 1
F | A5 1 F5 .5 A5 .5 C6 1 A5 1
C | G5 3 - 1
F | A5 .5 G5 .5 F5 1 C5 1 F5 1
C | E5 1 G5 .5 E5 .5 C5 2
D7 | F#5 1 A5 .5 F#5 .5 D5 1 F#5 1
G | G5 2 D5 1 F5 1
C | E5 1 G5 .5 C6 1.5 B5 .5 A5 .5
C7 | G5 1 E5 .5 C5 .5 Bb5 2
F | A5 1 C6 .5 A5 .5 F5 1 A5 1
Fm | Ab5 1 F5 .5 Ab5 .5 C6 2
C | G5 1 E5 1 C5 .5 D5 .5 E5 1
G | D5 1 G5 .5 F5 .5 D5 1 B4 1
C | C5 2 E5 .5 D5 .5 C5 1
C | C5 2 - 2
Am | E5 1 A5 .5 B5 .5 C6 2
Em | B5 1 G5 .5 E5 .5 B4 2
F | C5 1 F5 .5 G5 .5 A5 1 C6 1
C | G5 3 - 1
Am | A5 1 E5 .5 A5 .5 C6 1 A5 1
D7 | F#5 1 D5 .5 F#5 .5 A5 2
F | A5 1 G5 .5 F5 .5 C5 1 F5 1
G | G5 2 - .5 D5 .5 E5 .5 F5 .5`,
}

/** A full stadium, with pipes */
const galar: Song = {
  tempo: 120,
  beats: 4,
  duty: 0.25,
  arpeggio: ['02020202', '01210121'],
  bass: 'r.rfr.ro',
  hat: 'X.x.X.x.X.x.X.x.',
  snare: '....X.x.....X.xx',
  kick: 'X.......X.x.....',
  joins: 8,
  turns: 16,
  bars: `
D | D5 .5 A5 .5 A5 1 B5 .5 A5 .5 F#5 1
C | G5 1 E5 .5 G5 .5 E5 2
G | B4 .5 D5 .5 G5 1 A5 .5 G5 .5 D5 1
D | F#5 1 E5 .5 F#5 .5 D5 2
D | D5 .5 A5 .5 A5 1 B5 .5 C6 .5 A5 1
C | G5 1 E5 .5 G5 .5 C6 2
G | B5 1 A5 .5 G5 .5 D5 1 G5 1
A | A5 2 E5 2
Bm | F#5 .5 B5 .5 B5 1 A5 .5 F#5 .5 D5 1
G | G5 1 D5 .5 G5 .5 B5 2
D | A5 1 F#5 .5 A5 .5 D6 1 A5 1
A | C#6 1 B5 .5 A5 .5 E5 2
Bm | D5 .5 F#5 .5 B5 1 A5 1 F#5 1
G | G5 1 A5 .5 B5 .5 G5 1 D5 1
A | E5 1 F#5 .5 G5 .5 A5 1 C#5 1
D | D5 3 - 1
G | B5 2 G5 1 D5 1
D | A5 2 F#5 1 D5 1
Em | G5 1 F#5 .5 E5 .5 G5 1 B5 1
D | A5 3 - 1
G | D5 1 G5 1 B5 1 D6 1
D/F# | D6 1 A5 .5 F#5 .5 A5 2
C | C6 1 G5 .5 E5 .5 G5 1 C6 1
A | C#6 1.5 B5 .5 A5 1 E5 1`,
}

/** Palms, heels and warm evenings */
const paldea: Song = {
  tempo: 116,
  beats: 4,
  duty: 0.125,
  arpeggio: ['01201210', '02120212'],
  bass: 'r..r..f.',
  hat: 'x.xXx.xX',
  snare: '...x..X.',
  kick: 'X..X....',
  joins: 8,
  turns: 16,
  bars: `
Am | E5 1 A5 .5 B5 .5 C6 1 B5 .5 A5 .5
G | B5 1 G5 .5 A5 .5 G5 1 D5 1
F | A5 1 F5 .5 G5 .5 F5 1 C5 1
E | E5 .5 F5 .5 E5 .5 D5 .5 E5 2
Am | E5 1 A5 .5 B5 .5 C6 1 D6 .5 C6 .5
G | B5 1 D6 .5 C6 .5 B5 1 G5 1
F | A5 .5 Bb5 .5 A5 .5 G5 .5 F5 1 A5 1
E | G#5 1 B5 1 E5 2
C | G5 1 E5 .5 G5 .5 C6 2
G | B5 1 A5 .5 G5 .5 D5 2
F | A5 1 C6 .5 A5 .5 F5 1 A5 1
C | G5 2 E5 2
Dm | F5 1 A5 .5 F5 .5 D5 1 F5 1
Am | E5 1 C5 .5 E5 .5 A5 2
F | F5 .5 E5 .5 F5 .5 A5 .5 C6 1 A5 1
E | B5 .5 A5 .5 G#5 1 E5 2
F | C6 2 A5 1 F5 1
G | D6 2 B5 1 G5 1
C | E5 1 G5 .5 C6 1.5 B5 .5 G5 .5
Am | A5 3 - 1
Dm | D5 1 F5 .5 A5 1.5 G5 .5 F5 .5
Am | E5 1 A5 1 C6 2
F | A5 1 G5 .5 F5 .5 A5 1 C6 1
E | B5 1 G#5 1 E5 1 D5 .5 B4 .5`,
}

/** Who can it be? On tiptoe */
const game: Song = {
  tempo: 138,
  beats: 4,
  duty: 0.125,
  arpeggio: ['..1...2.', '01210121'],
  bass: 'r.f.r.f.',
  hat: 'x.x.x.xx',
  snare: '..x...x.',
  kick: 'X...X...',
  joins: 8,
  turns: 8,
  bars: `
Cm | G4 .5 C5 .5 - .5 Eb5 .5 D5 .5 C5 .5 - 1
Cm | G4 .5 C5 .5 - .5 Eb5 .5 G5 1 - 1
Ab | C5 .5 Eb5 .5 - .5 Ab5 .5 G5 .5 Eb5 .5 - 1
G | D5 .5 B4 .5 - .5 D5 .5 G5 1 - 1
Cm | G4 .5 C5 .5 - .5 Eb5 .5 D5 .5 C5 .5 - 1
Fm | F5 .5 Ab5 .5 - .5 C6 .5 Ab5 1 F5 1
G7 | G5 .5 F5 .5 D5 .5 B4 .5 D5 1 F5 1
Cm | Eb5 .5 D5 .5 C5 1 - 2
Eb | G5 1 Bb5 .5 G5 .5 Eb5 1 G5 1
Bb | F5 1 D5 .5 F5 .5 Bb5 2
Cm | Eb5 1 G5 .5 Eb5 .5 C5 1 Eb5 1
G | D5 2 B4 2
Ab | C5 1 Eb5 .5 Ab5 .5 C6 1 Ab5 1
Eb | Bb5 1 G5 .5 Eb5 .5 G5 2
Fm | Ab5 .5 G5 .5 F5 1 C5 1 F5 1
G7 | G5 .5 - .5 G5 .5 - .5 G5 1 F5 .5 D5 .5`,
}

/** A place to rest and get ready */
const home: Song = {
  tempo: 100,
  beats: 4,
  duty: 0.5,
  arpeggio: ['01210121', '02120212'],
  bass: 'r...f...',
  hat: 'x.x.x.x.',
  snare: '..x...x.',
  kick: 'X...x...',
  joins: 4,
  turns: 8,
  bars: `
Bb | F5 1 D5 .5 F5 .5 Bb5 1.5 A5 .5
Eb | G5 1 F5 .5 Eb5 .5 G5 2
F | A5 1 G5 .5 F5 .5 C5 1 F5 1
Bb | D5 3 - 1
Gm | D5 1 G5 .5 A5 .5 Bb5 1 G5 1
Cm | Eb5 1 G5 .5 F5 .5 Eb5 1 C5 1
F7 | A4 .5 C5 .5 Eb5 1 F5 1 A5 1
Bb | Bb5 2 F5 2
Eb | Bb5 1 G5 .5 Bb5 .5 Eb5 1 G5 1
D | F#5 1 A5 .5 F#5 .5 D5 2
Gm | G5 1 Bb5 .5 A5 .5 G5 1 D5 1
C7 | E5 1 G5 .5 E5 .5 C5 2
Eb | G5 1 F5 .5 Eb5 .5 Bb4 1 Eb5 1
Ebm | Gb5 1 F5 .5 Eb5 .5 Bb4 2
F7 | F5 1 C5 1 A5 1 G5 .5 Eb5 .5
Bb | D5 1 Bb4 1 - 2`,
}

/** The regions in the order of their generations */
export const REGION_SONGS = [kanto, johto, hoenn, sinnoh, teselia, kalos, alola, galar, paldea]

/** The one of a region is the number of its generation */
export type Theme = number | 'game' | 'home'
export const songOf = (theme: Theme): Song =>
  theme === 'game' ? game : theme === 'home' ? home : (REGION_SONGS[theme - 1] ?? kanto)
