import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { RefObject } from 'react'
import { loadModels } from '../../data/load'
import type { PokemonTypeName } from '../../lib/pokemonTypes'
import type { Phase } from '../../three/types'
import { useMedia } from '../../ui/hooks'
import { draughtOf, floats, isGiant, turned } from './bodies'
import { firstPicture, modelFor, picturesOf } from './pictures'
import { LOW, placeSubject, projectionBox, WIDE } from './placement'
import { stageHost } from './stageHost'

export type Mode = 'hologram' | 'world'

interface Wanted {
  /** Id of the form, or of the species itself */
  form: number
  /** Name of the form, or null for the usual one */
  slug: string | null
  types: PokemonTypeName[]
  height: number
  shiny: boolean
  /** Its picture came flying from the list and stands on the projector */
  arriving: boolean
  /** False while the form that the address asks for is not known yet: nobody else is shown */
  known: boolean
}

/** Seconds that the picture takes to become light. The same as `absorb` in pokemon.css. */
const ABSORB = 0.45

interface Staged {
  phase: Phase
  /** There is no 3D: the page shows the picture by itself */
  still: boolean
  /** Its 3D model does not exist, so what the stage projects is a picture */
  picture: boolean
  /** Not even a picture of it could be found */
  missing: boolean
}

/** Keeps the stage showing what the page is about. */
export function useStage(wanted: Wanted, mode: Mode): Staged {
  const state = useSyncExternalStore(stageHost.subscribe, stageHost.read)
  const { form, slug, shiny, height, known } = wanted
  const name = `${form}${shiny ? ' shiny' : ''}`
  const [found, setFound] = useState({ name: '', picture: false, missing: false })
  const latest = useRef({ types: wanted.types, mode, arriving: wanted.arriving })

  useEffect(() => {
    stageHost.enter()
    return stageHost.leave
  }, [])

  useEffect(() => {
    latest.current = { types: wanted.types, mode, arriving: wanted.arriving }
  })

  useEffect(() => {
    if (!known) return
    let gone = false
    const prepare = async () => {
      const book = await loadModels().catch(() => ({}))
      const model = turned(modelFor(book, form, shiny), slug)
      const pictures = picturesOf(form, shiny)
      const picture = model ? pictures[0] : await firstPicture(pictures)
      if (gone) return
      setFound({ name, picture: !model, missing: picture === null })
      if (picture === null) return
      const { types, mode: stopAt, arriving } = latest.current
      const lead = arriving ? ABSORB : 0
      const body = slug ? { giant: isGiant(slug), floats: floats(slug) } : {}
      const draught = draughtOf(form)
      const subject = { id: form, types, height, model, picture, draught, ...body }
      stageHost.show(name, subject, { stopAt, lead })
    }
    void prepare()
    return () => {
      gone = true
    }
  }, [form, slug, shiny, height, name, known])

  useEffect(() => stageHost.go(mode), [mode])

  const live = known && state.shown === name ? state.phase : 'loading'
  const still = state.status === 'unavailable' || live === 'error'
  const played = useStillPhase(still, name, mode)
  return {
    phase: still ? played : live,
    still,
    picture: found.name === name && found.picture,
    missing: found.name === name && found.missing,
  }
}

/** The same steps for the picture that takes the place of the stage. */
function useStillPhase(on: boolean, name: string, mode: Mode): Phase {
  const [open, setOpen] = useState('')
  const calm = useMedia('(prefers-reduced-motion: reduce)')
  useEffect(() => {
    if (!on || mode === 'hologram') return
    const timer = window.setTimeout(() => setOpen(name), calm ? 0 : 1300)
    return () => {
      window.clearTimeout(timer)
      setOpen('')
    }
  }, [on, name, mode, calm])
  return open === name && mode === 'world' ? 'world' : 'hologram'
}

/**
 * Moves the camera with the scroll, and leaves in CSS variables of the page where the subject is.
 * Runs before the first paint, because the picture of the list flies there.
 * filled: the data is in the page, with its windows.
 */
export function usePlacement(page: RefObject<HTMLElement | null>, filled: boolean) {
  useLayoutEffect(() => {
    const root = page.current!
    let frame = 0
    const apply = () => {
      frame = 0
      const width = document.documentElement.clientWidth
      // The canvas is as tall as the screen without the bars of the browser
      const canvas = document.querySelector<HTMLElement>('.stage-canvas:not([data-away])')
      const height = canvas?.clientHeight || window.innerHeight
      const data = root.querySelector<HTMLElement>('.poke-data')
      const sheet = width >= WIDE ? (data?.offsetWidth ?? 0) : 0
      const y = window.scrollY
      const reading = y / (window.innerHeight * 0.8)
      const low = window.matchMedia(LOW).matches ? window.innerHeight : undefined
      const place = placeSubject(width, height, sheet, reading, low)
      const end = document.documentElement.scrollHeight - window.innerHeight
      stageHost.place(place, end > 0 ? y / end : 0)
      const { size, left, top } = projectionBox(width, height, place)
      root.style.setProperty('--subject', `${Math.round(size)}px`)
      root.style.setProperty('--subject-left', `${Math.round(left)}px`)
      root.style.setProperty('--subject-top', `${Math.round(top)}px`)
      root.style.setProperty('--subject-x', `${Math.round((place.x + 0.5) * width)}px`)
      // Where its free space starts, for the dock of low windows
      const room = place.room ? (place.x + 0.5) * width - (place.room * place.zoom * height) / 2 : 0
      root.style.setProperty('--room', `${Math.round(room)}px`)
    }
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(apply)
    }
    apply()
    window.addEventListener('scroll', ask, { passive: true })
    const sizes = new ResizeObserver(ask)
    sizes.observe(document.documentElement)
    sizes.observe(root)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', ask)
      sizes.disconnect()
    }
  }, [page])

  // On phones the data covers everything between its windows: nobody would see what is drawn.
  // The windows come with the data, later than the page. They wake it up a little before showing.
  useEffect(() => {
    const seen = new Set<Element>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) seen.add(target)
          else seen.delete(target)
        }
        stageHost.cover(seen.size === 0 && window.innerWidth < WIDE)
      },
      { rootMargin: '160px 0px' },
    )
    const windows = page.current!.querySelectorAll('.poke-hero, .poke-window')
    for (const element of windows) observer.observe(element)
    return () => observer.disconnect()
  }, [page, filled])
}
