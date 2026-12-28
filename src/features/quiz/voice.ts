// The cries, ready before they are needed so that one can sound in the middle of the reveal and
// not only in the press of a button. The browser has to have heard a press before: see `wake`.
import { audio } from '../../lib/audio'
import { cryOf } from '../pokemon/pictures'

const VOLUME = 0.5
/** Seconds to silence one that is sounding, without a click */
const HUSH = 0.06

let sounding: { source: AudioBufferSourceNode; gain: GainNode } | null = null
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

export const voice = {
  preload(id: number) {
    load(id).catch(() => {})
  },

  /** Call it in a press, even if the sound comes later */
  wake: audio.wake,
  awake: audio.awake,

  hush() {
    turn++
    if (!sounding) return
    const { source, gain } = sounding
    const { context } = gain
    sounding = null
    gain.gain.setTargetAtTime(0, context.currentTime, HUSH / 3)
    source.stop(context.currentTime + HUSH)
  },

  /** Resolves when it ends, or at once if another takes its place. Fails if it cannot be heard. */
  async play(id: number): Promise<void> {
    voice.hush()
    const mine = turn
    const cry = await load(id)
    // The press that wakes it up can be the one that asks for the cry
    const context = audio.context()
    if (mine !== turn || !context) return
    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = cry
    gain.gain.value = VOLUME
    source.connect(gain).connect(context.destination)
    sounding = { source, gain }
    const end = audio.talk()
    await new Promise<void>((resolve) => {
      source.onended = () => resolve()
      source.start()
    })
    end()
  },
}
