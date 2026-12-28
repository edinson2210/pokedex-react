// The Pokedex says who it is: its cry when its body is formed, and then its recorded voice, or the
// one of the phone when the recording does not come. Browsers are silent until the first press: whoever arrives by a link hears it then.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { audio } from '../../lib/audio'
import { createSwitch } from '../../lib/switch'
import { voice } from '../quiz/voice'

/** Milliseconds between the cry and the words */
const BREATH = 250
/** Some phones never say that they ended: the music does not wait for more than this */
const LONGEST = 6000

export const sound = createSwitch('pokedex-sound', () => window.localStorage)
export const useSound = () => useSyncExternalStore(sound.subscribe, sound.read)

/** `said` is how to write a name for a voice that reads Spanish: most of them are English */
export function spoken(full: string, genus?: string, name = '', said = name): string {
  const heard = full.replace(name, said).replace('♀', ' hembra').replace('♂', ' macho')
  return [heard, genus].flatMap((part) => (part ? `${part}.` : [])).join(' ')
}

/** From the best one on. Android writes them with a low line. */
const ACCENTS = [/^es[-_]AR/i, /^es[-_](419|US|MX|UY|CL|CO)/i, /^es([-_]|$)/i]

export function chooseVoice<T extends { lang: string }>(voices: readonly T[]): T | undefined {
  for (const accent of ACCENTS) {
    const found = voices.find(({ lang }) => accent.test(lang))
    if (found) return found
  }
}

const speech = () => ('speechSynthesis' in window ? window.speechSynthesis : null)

function say(text: string) {
  const mouth = speech()
  if (!mouth) return
  const voices = mouth.getVoices()
  const chosen = chooseVoice(voices)
  // Another language would make a mess of it. An empty list only means that they are still coming.
  if (voices.length && !chosen) return
  const words = new SpeechSynthesisUtterance(text)
  words.lang = chosen?.lang.replace('_', '-') ?? 'es-MX'
  if (chosen) words.voice = chosen
  const end = audio.talk()
  words.onend = words.onerror = end
  window.setTimeout(end, LONGEST)
  mouth.cancel()
  mouth.speak(words)
}

/** Some forms have no cry of their own: the games use the one of the species. */
export async function cry(form: number, species: number): Promise<void> {
  let trouble: unknown
  for (const id of new Set([form, species])) {
    try {
      return await voice.play(id)
    } catch (error) {
      trouble = error
    }
  }
  throw trouble
}

/** Changes with each order: what was going to be said is not wanted any more */
let order = 0

export function hush() {
  order++
  voice.hush()
  speech()?.cancel()
  if (telling) setTelling(false)
}

const listeners = new Set<() => void>()
let telling = false
function setTelling(now: boolean) {
  telling = now
  for (const listener of listeners) listener()
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
/** The recording is sounding */
export const useTelling = () => useSyncExternalStore(subscribe, () => telling)

/** Who it is. `words` are for the voice of the phone, if the recording cannot be heard. */
export async function tell(form: number, words: string): Promise<void> {
  hush()
  const mine = order
  setTelling(true)
  try {
    await voice.say(form)
  } catch {
    if (mine === order) say(words)
  }
  if (mine === order) setTelling(false)
}

/** Safari only lets speak to who has spoken in a press */
let warm = false
/** For the whole visit: any press lets the sounds that come later be heard */
export function listenForPresses() {
  const press = () => {
    voice.wake()
    if (warm) return
    warm = true
    const mouth = speech()
    if (!mouth) return
    const nothing = new SpeechSynthesisUtterance(' ')
    nothing.volume = 0
    mouth.speak(nothing)
  }
  // Not every browser counts the same ones as a press
  for (const kind of ['pointerup', 'touchend', 'click', 'keydown']) {
    window.addEventListener(kind, press, true)
  }
  // It would go on speaking in the pocket
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush()
  })
}

interface Announced {
  /** Id of the form on screen */
  form: number
  species: number
  words: string
  /** Its body is formed */
  arrived: boolean
}

/**
 * Each time that somebody arrives, and not again while they stay: turning it into light and back
 * does not say it twice.
 */
export function useAnnouncer({ form, species, words, arrived }: Announced) {
  const on = useSound()
  const said = useRef<number | null>(null)
  const stops = useRef(() => {})
  const latest = useRef(words)
  useEffect(() => {
    latest.current = words
  })
  useEffect(() => {
    if (!on) return
    voice.preload(form)
    voice.preloadWords(form)
  }, [on, form])

  useEffect(() => {
    if (!arrived || said.current === form) return
    said.current = form
    if (!sound.read()) return
    const mine = order
    let pause = 0
    const announce = async () => {
      await voice.awake()
      if (mine !== order) return
      await cry(form, species).catch(() => {})
      if (mine !== order) return
      pause = window.setTimeout(() => {
        if (mine === order) void tell(form, latest.current)
      }, BREATH)
    }
    void announce()
    // Going back to a hologram does not silence it, so this is not the end of the effect
    stops.current = () => window.clearTimeout(pause)
  }, [arrived, form, species])

  // Another one comes, or the page is left
  useEffect(
    () => () => {
      // Coming back to it says it again
      said.current = null
      stops.current()
      hush()
    },
    [form],
  )
  useEffect(() => {
    if (on) return
    stops.current()
    hush()
  }, [on])
}
