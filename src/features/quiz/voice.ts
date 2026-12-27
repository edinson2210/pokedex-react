// The cries, ready before they are needed so that one can sound in the middle of the reveal and
// not only in the press of a button. The browser has to have heard a press before: see `wake`.
import { cryOf } from '../pokemon/pictures'

const VOLUME = 0.5
/** Seconds to silence one that is sounding, without a click */
const HUSH = 0.06

let context: AudioContext | null = null
let sounding: { source: AudioBufferSourceNode; gain: GainNode } | null = null
/** Who waits for the browser to let sounds be heard */
let waiting: (() => void)[] = []
/** Changes with each order: a cry that arrives late is not wanted any more */
let turn = 0
const cries = new Map<number, Promise<AudioBuffer>>()

async function fetchCry(id: number): Promise<AudioBuffer> {
  const response = await fetch(cryOf(id))
  if (!response.ok) throw new Error(`Cry ${id}: ${response.status}`)
  // Decoding does not need a context that is allowed to sound
  return new OfflineAudioContext(1, 1, 44100).decodeAudioData(await response.arrayBuffer())
}

function load(id: number): Promise<AudioBuffer> {
  const known = cries.get(id)
  if (known) return known
  const coming = fetchCry(id)
  cries.set(id, coming)
  // The next try starts again
  coming.catch(() => cries.delete(id))
  return coming
}

function tell() {
  if (context?.state !== 'running') return
  const heard = waiting
  waiting = []
  for (const one of heard) one()
}

export const voice = {
  preload(id: number) {
    load(id).catch(() => {})
  },

  /** Call it in a press, even if the sound comes later */
  wake() {
    if (!context) {
      context = new AudioContext()
      context.addEventListener('statechange', tell)
    }
    if (context.state === 'running') tell()
    else void context.resume().catch(() => {})
  },

  /** Resolves when sounds can be heard: at once, or with the first press that calls `wake` */
  awake(): Promise<void> {
    if (context?.state === 'running') return Promise.resolve()
    return new Promise((resolve) => void waiting.push(resolve))
  },

  hush() {
    turn++
    if (!sounding || !context) return
    const { source, gain } = sounding
    sounding = null
    gain.gain.setTargetAtTime(0, context.currentTime, HUSH / 3)
    source.stop(context.currentTime + HUSH)
  },

  /** Resolves when it ends, or at once if another takes its place. Fails if it cannot be heard. */
  async play(id: number): Promise<void> {
    voice.hush()
    const mine = turn
    const cry = await load(id)
    if (mine !== turn || !context) return
    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = cry
    gain.gain.value = VOLUME
    source.connect(gain).connect(context.destination)
    sounding = { source, gain }
    await new Promise<void>((resolve) => {
      source.onended = () => resolve()
      source.start()
    })
  },
}
