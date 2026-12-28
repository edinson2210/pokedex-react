// The cries and the recorded voice of the Pokedex, ready before they are needed so that one can sound in the middle of the reveal and
// not only in the press of a button. The browser has to have heard a press before: see `wake`.
import { audio } from '../../lib/audio'
import { cryOf, voiceOf } from '../pokemon/pictures'

const CRY_VOLUME = 0.5
/** Recordings of the voice that are kept: they are long */
const KEPT = 6
/** Seconds to silence one that is sounding, without a click */
const HUSH = 0.06

let sounding: { source: AudioBufferSourceNode; gain: GainNode } | null = null
/** Changes with each order: a cry that arrives late is not wanted any more */
let turn = 0
const sounds = new Map<string, Promise<AudioBuffer>>()

async function fetchSound(url: string): Promise<AudioBuffer> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  // Decoding does not need a context that is allowed to sound
  return new OfflineAudioContext(1, 1, 44100).decodeAudioData(await response.arrayBuffer())
}

function load(url: string): Promise<AudioBuffer> {
  const known = sounds.get(url)
  if (known) return known
  const coming = fetchSound(url)
  sounds.set(url, coming)
  // The next try starts again
  coming.catch(() => sounds.delete(url))
  return coming
}

function loadVoice(id: number): Promise<AudioBuffer> {
  const coming = load(voiceOf(id))
  const voices = [...sounds.keys()].filter((url) => url.startsWith('/voices/'))
  for (const old of voices.slice(0, -KEPT)) sounds.delete(old)
  return coming
}

/** Resolves when it ends, or at once if another takes its place. Fails if it cannot be heard. */
async function play(coming: Promise<AudioBuffer>, volume: number): Promise<void> {
  voice.hush()
  const mine = turn
  const buffer = await coming
  // The press that wakes it up can be the one that asks for the sound
  const context = audio.context()
  if (mine !== turn || !context) return
  const source = context.createBufferSource()
  const gain = context.createGain()
  source.buffer = buffer
  gain.gain.value = volume
  source.connect(gain).connect(context.destination)
  sounding = { source, gain }
  const end = audio.talk()
  await new Promise<void>((resolve) => {
    source.onended = () => resolve()
    source.start()
  })
  end()
}

export const voice = {
  preload(id: number) {
    load(cryOf(id)).catch(() => {})
  },
  preloadWords(id: number) {
    loadVoice(id).catch(() => {})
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

  /** The cry. See `play`. */
  play: (id: number) => play(load(cryOf(id)), CRY_VOLUME),
  /** Who it is, recorded: a species with its text, or a form with its name */
  say: (id: number) => play(loadVoice(id), 1),
}
