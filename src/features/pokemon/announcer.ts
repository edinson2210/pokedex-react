// The Pokedex says who it is: its cry when its body is formed, and then its name with the voice of
// the phone. Browsers are silent until the first press: whoever arrives by a link hears it then.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { voice } from '../quiz/voice'
import { canPlayCries } from './cries'

const KEY = 'pokedex-sound'
/** Milliseconds between the cry and the words */
const BREATH = 250

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

/** Whether it speaks by itself. The storage comes from a function because naming it can throw. */
export function createSwitch(storage: () => Storage) {
  const listeners = new Set<() => void>()
  let on = true
  try {
    on = storage().getItem(KEY) !== 'off'
  } catch {
    // Blocked: it lasts the visit
  }
  return {
    read: () => on,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    set(next: boolean) {
      on = next
      try {
        storage().setItem(KEY, next ? 'on' : 'off')
      } catch {
        // Blocked or full
      }
      for (const listener of listeners) listener()
    },
  }
}

export const sound = createSwitch(() => window.localStorage)
export const useSound = () => useSyncExternalStore(sound.subscribe, sound.read)

export function spoken(name: string, genus?: string): string {
  const said = name.replace('♀', ' hembra').replace('♂', ' macho')
  return [said, genus].flatMap((part) => (part ? `${part}.` : [])).join(' ')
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

export function hush() {
  voice.hush()
  speech()?.cancel()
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
  for (const kind of ['pointerup', 'keydown']) window.addEventListener(kind, press, true)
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
    if (on && canPlayCries()) voice.preload(form)
  }, [on, form])

  useEffect(() => {
    if (!arrived || said.current === form) return
    said.current = form
    if (!sound.read()) return
    let gone = false
    let pause = 0
    const announce = async () => {
      await voice.awake()
      if (gone) return
      if (canPlayCries()) await cry(form, species).catch(() => {})
      if (gone) return
      pause = window.setTimeout(() => say(latest.current), BREATH)
    }
    void announce()
    // Going back to a hologram does not silence it, so this is not the end of the effect
    stops.current = () => {
      gone = true
      window.clearTimeout(pause)
    }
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
