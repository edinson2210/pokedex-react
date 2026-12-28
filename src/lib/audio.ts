// The one audio context of the app, for the cries and the music, and who has the word in it.
// Browsers are silent until the first press: `wake` has to be called in one.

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
    if (!context) {
      context = new AudioContext()
      context.addEventListener('statechange', tell)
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
