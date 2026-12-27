import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { RefObject } from 'react'
import { loadModels } from '../../data/load'
import type { ModelBook } from '../../data/types'
import type { Phase, Subject } from '../../three/types'
import { draughtOf, floats, isGiant, turned } from '../pokemon/bodies'
import { firstPicture, modelFor, picturesOf } from '../pokemon/pictures'
import { stageHost } from '../pokemon/stageHost'
import type { Contender } from './contender'

export type Pair = readonly [Contender, Contender]

/** Milliseconds on the projector after which its world is not going to open */
export const NO_WORLD = 9000

/** What the stage has to know of one of them, with the first of its pictures */
export function subjectWith(
  book: ModelBook,
  { id, slug, types, height, long }: Contender,
): Subject {
  return {
    id,
    types,
    height,
    long,
    model: turned(modelFor(book, id, false), slug),
    picture: picturesOf(id)[0],
    draught: draughtOf(id),
    giant: isGiant(slug),
    floats: floats(slug),
  }
}

async function subjectOf(contender: Contender): Promise<Subject> {
  const subject = subjectWith(await loadModels().catch(() => ({})), contender)
  if (subject.model) return subject
  // The stage leaves out the one that has nothing to show
  const picture = await firstPicture(picturesOf(contender.id))
  return picture ? { ...subject, picture } : subject
}

export interface Staged {
  phase: Phase
  /** There is no 3D: the page draws them by itself */
  flat: boolean
  /** They stay on the projector, where both are as big as each other */
  stuck: boolean
}

/** Keeps the stage showing both. Null while it is not known who they are. */
export function usePair(pair: Pair | null): Staged {
  const state = useSyncExternalStore(stageHost.subscribe, stageHost.read)
  const name = pair ? `pair ${pair[0].id} ${pair[1].id}` : ''
  const [waited, setWaited] = useState('')
  const latest = useRef(pair)

  useEffect(() => {
    stageHost.enter()
    return stageHost.leave
  }, [])
  useEffect(() => {
    latest.current = pair
  })

  useEffect(() => {
    if (!latest.current) return
    let gone = false
    void Promise.all(latest.current.map(subjectOf)).then(([subject, beside]) => {
      if (!gone) stageHost.show(name, subject, { stopAt: 'world', beside })
    })
    return () => {
      gone = true
    }
  }, [name])

  const phase = name && state.shown === name ? state.phase : 'loading'
  useEffect(() => {
    if (phase !== 'hologram') return
    const timer = window.setTimeout(() => setWaited(name), NO_WORLD)
    return () => window.clearTimeout(timer)
  }, [phase, name])

  return {
    phase,
    flat: state.status === 'unavailable' || phase === 'error',
    stuck: phase === 'hologram' && waited === name,
  }
}

/** Keeps both inside their box of the page, and lets the stage rest when it cannot be seen. */
export function useFrame(view: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const box = view.current!
    const apply = () => {
      const canvas = document.querySelector<HTMLElement>('.stage-canvas:not([data-away])')
      const width = document.documentElement.clientWidth
      const height = canvas?.clientHeight || window.innerHeight
      const free = box.getBoundingClientRect()
      const place = {
        x: (free.left + free.width / 2) / width - 0.5,
        y: (free.top + free.height / 2) / height - 0.5,
        zoom: free.height / height,
        room: free.width / Math.max(1, free.height),
      }
      stageHost.place(place, 0)
    }
    apply()
    const sizes = new ResizeObserver(apply)
    sizes.observe(box)
    sizes.observe(document.documentElement)
    window.addEventListener('scroll', apply, { passive: true })
    const seen = new IntersectionObserver(
      ([{ isIntersecting }]) => stageHost.cover(!isIntersecting),
      { rootMargin: '120px 0px' },
    )
    seen.observe(box)
    return () => {
      sizes.disconnect()
      seen.disconnect()
      window.removeEventListener('scroll', apply)
    }
  }, [view])
}
