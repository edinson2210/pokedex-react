// The sound chip: four waves and a noise, as in the old portable consoles. It plays a song bar by
// bar in any context, so that a check can listen to it without a speaker.
import { readSong, swung } from './score'
import type { Bar, Drum, Note } from './score'
import type { Song } from './songs'

const HARMONICS = 24
/** Seconds that a fade lasts */
const FADE = 0.5

function pulse(context: BaseAudioContext, duty: number): PeriodicWave {
  const real = new Float32Array(HARMONICS)
  const imag = new Float32Array(HARMONICS)
  for (let n = 1; n < HARMONICS; n++) {
    // The last ones fade: a square with all its edge hurts
    const size = (2 / (n * Math.PI)) * Math.sin(Math.PI * n * duty) * (1 - n / 30)
    real[n] = size * Math.cos(Math.PI * n * duty)
    imag[n] = size * Math.sin(Math.PI * n * duty)
  }
  return context.createPeriodicWave(real, imag, { disableNormalization: true })
}

/** A triangle drawn with steps, as theirs */
function stairs(context: BaseAudioContext): PeriodicWave {
  const size = 512
  const real = new Float32Array(HARMONICS)
  const imag = new Float32Array(HARMONICS)
  for (let i = 0; i < size; i++) {
    const up = 2 * Math.abs((2 * i) / size - 1) - 1
    const level = Math.round(up * 7.5) / 7.5
    for (let n = 1; n < HARMONICS; n++) {
      const angle = (2 * Math.PI * n * i) / size
      real[n] += (2 / size) * level * Math.cos(angle)
      imag[n] += (2 / size) * level * Math.sin(angle)
    }
  }
  return context.createPeriodicWave(real, imag, { disableNormalization: true })
}

const HITS: Record<Drum, { long: number; fall: number; hold: number }> = {
  hat: { long: 0.045, fall: 75, hold: 1 },
  snare: { long: 0.14, fall: 26, hold: 3 },
  kick: { long: 0.13, fall: 24, hold: 1 },
}

function hitOf(context: BaseAudioContext, drum: Drum): AudioBuffer {
  const { long, fall, hold } = HITS[drum]
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, Math.ceil(long * rate), rate)
  const data = buffer.getChannelData(0)
  let phase = 0
  let level = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    let sound: number
    if (drum === 'kick') {
      phase += (150 * Math.exp(-t * 28) + 42) / rate
      sound = Math.sin(2 * Math.PI * phase) * 1.5
    } else {
      const before = level
      if (i % hold === 0) level = Math.random() < 0.5 ? -1 : 1
      sound = drum === 'hat' ? (level - before) * 0.4 : level
    }
    data[i] = sound * Math.exp(-t * fall)
  }
  return buffer
}

interface Voice {
  wave: PeriodicWave
  volume: number
  /** How fast it goes out while it is held. Without it, it stays. */
  decay?: number
  /** Hundredths of a semitone */
  vibrato?: number
  /** From -1, at the left, to 1 */
  side?: number
}

export interface Playing {
  /** Seconds of a bar */
  bar: number
  bars: number
  /** Writes down a bar for a moment to come */
  schedule(index: number, when: number): void
  stop(): void
}

/** Sets a song up. It is silent until its bars are scheduled. */
export function playOn(context: BaseAudioContext, song: Song, out: AudioNode): Playing {
  const bars = readSong(song)
  const beat = 60 / song.tempo
  const all = context.createGain()
  all.connect(out)
  const running: OscillatorNode[] = []

  const makeVoice = ({ wave, volume, decay, vibrato, side = 0 }: Voice, to: AudioNode = all) => {
    const source = context.createOscillator()
    const gain = context.createGain()
    const place = context.createStereoPanner()
    source.setPeriodicWave(wave)
    gain.gain.value = 0
    place.pan.value = side
    source.connect(gain).connect(place).connect(to)
    source.start()
    running.push(source)
    let shake: AudioParam | null = null
    if (vibrato) {
      const wobble = context.createOscillator()
      const depth = context.createGain()
      wobble.frequency.value = 5.6
      depth.gain.value = 0
      wobble.connect(depth).connect(source.detune)
      wobble.start()
      running.push(wobble)
      shake = depth.gain
    }
    return ({ at, long, key, strong }: Note, when: number) => {
      const start = when + swung(at, song.swing) * beat
      const end = when + swung(at + long, song.swing) * beat
      const level = strong * volume
      source.frequency.setValueAtTime(440 * 2 ** ((key - 69) / 12), start)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(level, start + 0.004)
      gain.gain.setTargetAtTime(decay ? 0 : level * 0.72, start + 0.004, 1 / (decay ?? 9))
      gain.gain.setTargetAtTime(0, Math.max(start + 0.01, end - 0.018), 0.005)
      if (!shake || !vibrato) return
      shake.setValueAtTime(0, start)
      if (end - start < 0.4) return
      shake.setValueAtTime(0, start + 0.22)
      shake.linearRampToValueAtTime(vibrato, start + 0.37)
    }
  }

  // The melody comes back twice, each time softer
  const lead = context.createGain()
  lead.connect(all)
  for (const [turns, share] of [
    [1, 0.3],
    [2, 0.09],
  ]) {
    const late = context.createDelay(3)
    const soft = context.createGain()
    late.delayTime.value = 0.75 * turns * beat
    soft.gain.value = share
    lead.connect(late).connect(soft).connect(all)
  }

  const voices: [keyof Omit<Bar, 'drums'>, ReturnType<typeof makeVoice>][] = [
    ['melody', makeVoice({ wave: pulse(context, song.duty), volume: 0.3, vibrato: 16 }, lead)],
    ['second', makeVoice({ wave: pulse(context, 0.5), volume: 0.13, vibrato: 10, side: 0.3 })],
    ['arpeggio', makeVoice({ wave: pulse(context, 0.125), volume: 0.22, decay: 5.5, side: -0.3 })],
    ['bass', makeVoice({ wave: stairs(context), volume: 0.36, decay: 1.2 })],
  ]
  const hits = {
    hat: hitOf(context, 'hat'),
    snare: hitOf(context, 'snare'),
    kick: hitOf(context, 'kick'),
  }
  const strike = (drum: Drum, strong: number, when: number) => {
    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = hits[drum]
    gain.gain.value = strong * 0.1
    source.connect(gain).connect(all)
    source.start(when)
  }

  return {
    bar: song.beats * beat,
    bars: bars.length,
    schedule(index, when) {
      const bar = bars[index % bars.length]
      for (const [name, play] of voices) for (const note of bar[name]) play(note, when)
      for (const { at, drum, strong } of bar.drums) {
        strike(drum, strong, when + swung(at, song.swing) * beat)
      }
    },
    stop() {
      const now = context.currentTime
      all.gain.setTargetAtTime(0, now, FADE / 4)
      for (const source of running) source.stop(now + FADE)
      running[0].onended = () => all.disconnect()
    },
  }
}
