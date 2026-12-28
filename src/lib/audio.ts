// The one audio context of the app, for the cries and the music, and who has the word in it.
// Browsers are silent until the first press: `wake` has to be called in one.

// An iPhone in silence, with its side button, silences the pages too, unless they say that what
// sounds is what one came for, as a video. From iOS 16.4 on it is asked for.
const session = (navigator as { audioSession?: { type: string } }).audioSession
if (session) session.type = 'playback'

/** Before it could be asked for: an audio without sound that plays does the same for the page */
let silence: HTMLAudioElement | null = null
function playSilence() {
  if (session || !/iPhone|iPad|iPod/.test(navigator.userAgent)) return
  if (!silence) {
    // A tenth of a second of 8 bits, where 128 is silence
    const bytes = new Uint8Array(844).fill(128)
    const head = new DataView(bytes.buffer)
    const words = [0x52494646, 0, 0x57415645, 0x666d7420, 0, 0, 0, 0, 0, 0x64617461]
    words.forEach((word, i) => word && head.setUint32(i * 4, word))
    for (const [at, value] of [
      [4, 836],
      [16, 16],
      [20, 0x10001],
      [24, 8000],
      [28, 8000],
      [32, 0x80001],
      [40, 800],
    ]) {
      head.setUint32(at, value, true)
    }
    silence = new Audio(URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' })))
    silence.loop = true
  }
  void silence.play().catch(() => {})
}

let context: AudioContext | null = null
let speakers = 0
const listeners = new Set<() => void>()
const tell = () => {
  for (const listener of [...listeners]) listener()
}

export const audio = {
  /** Null while sounds cannot be heard */
  running: () => (context?.state === 'running' ? context : null),

  /** Also while it wakes up: what starts then is heard as soon as it can. Null before `wake`. */
  context: () => context,

  wake() {
    playSilence()
    if (!context) {
      context = new AudioContext()
      context.addEventListener('statechange', tell)
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) silence?.pause()
        // After a call, or another app with sound, it does not come back by itself
        else if (!audio.running()) void context?.resume().catch(() => {})
      })
    }
    if (context.state === 'running') tell()
    else void context.resume().catch(() => {})
  },

  /** Resolves when sounds can be heard: at once, or with the first press that calls `wake` */
  awake(): Promise<void> {
    if (audio.running()) return Promise.resolve()
    return new Promise((resolve) => {
      const leave = audio.subscribe(() => {
        if (!audio.running()) return
        leave()
        resolve()
      })
    })
  },

  /** Hears when sounds can be heard, or not any more, and when somebody talks or ends */
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },

  /** Somebody talks and the music gives way, until the function that it returns is called */
  talk() {
    speakers++
    tell()
    let ended = false
    return () => {
      if (ended) return
      ended = true
      speakers--
      tell()
    }
  },
  talking: () => speakers > 0,
}
