import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { RefObject } from 'react'
import { loadModels } from '../../data/load'
import type { DexEntry } from '../../data/types'
import type { Subject } from '../../three/types'
import { useMedia } from '../../ui/hooks'
import { draughtOf } from '../pokemon/bodies'
import { firstPicture, modelFor, picturesOf } from '../pokemon/pictures'
import { placeInWorld, placeInside, projectionBox } from '../pokemon/placement'
import { stageHost } from '../pokemon/stageHost'

/** Milliseconds with the secret on the projector before the next one is got ready */
const SETTLED = 1700
/** What the picture takes to get its colours without 3D. The same as `quiz-fill` in quiz.css. */
const FILLS_IN = 1000

async function subjectOf({ id, types, height }: DexEntry): Promise<Subject | null> {
  const model = modelFor(await loadModels().catch(() => ({})), id, false)
  const pictures = picturesOf(id)
  const picture = model ? pictures[0] : await firstPicture(pictures)
  return picture === null ? null : { id, types, height, model, picture, draught: draughtOf(id) }
}

export interface Secret {
  /** There is something to look at */
  visible: boolean
  /** Its world has opened */
  open: boolean
  /** There is no 3D: the page has to show its picture by itself */
  flat: boolean
}

/** Keeps the stage showing the secret, or telling it, with the next one ready behind. */
export function useSecret(entry: DexEntry, told: boolean, next: DexEntry | undefined): Secret {
  const state = useSyncExternalStore(stageHost.subscribe, stageHost.read)
  const calm = useMedia('(prefers-reduced-motion: reduce)')
  const name = `secret ${entry.id}`
  const [lost, setLost] = useState('')
  const [filled, setFilled] = useState('')
  const goal = told ? 'world' : 'hologram'
  const latest = useRef(goal)

  useEffect(() => {
    stageHost.enter()
    return stageHost.leave
  }, [])

  useEffect(() => {
    let gone = false
    void subjectOf(entry).then((subject) => {
      if (gone) return
      if (!subject) return setLost(name)
      stageHost.show(name, subject, { stopAt: latest.current as typeof goal, disguised: true })
    })
    return () => {
      gone = true
    }
  }, [entry, name])

  useEffect(() => {
    latest.current = goal
    if (stageHost.read().shown === name) stageHost.go(goal)
  }, [goal, name])

  const phase = state.shown === name ? state.phase : 'loading'
  const flat = state.status === 'unavailable' || phase === 'error' || lost === name
  const waiting = flat || phase === 'hologram'

  useEffect(() => {
    if (!next || !waiting) return
    const timer = window.setTimeout(() => {
      void subjectOf(next).then((subject) => {
        if (!subject) return
        if (flat) void firstPicture([subject.picture])
        else stageHost.preload(subject)
      })
    }, SETTLED)
    return () => window.clearTimeout(timer)
  }, [next, waiting, flat])

  useEffect(() => {
    if (!flat || !told) return
    const timer = window.setTimeout(() => setFilled(name), calm ? 0 : FILLS_IN)
    return () => window.clearTimeout(timer)
  }, [flat, told, name, calm])

  return {
    visible: flat || phase !== 'loading',
    open: flat ? told && filled === name : phase === 'world',
    flat,
  }
}

/**
 * Keeps the projector inside its box of the page, and says in CSS where its subject stands.
 * `shows` is the size of the subject, in metres, once its world is there.
 */
export function useView(
  page: RefObject<HTMLElement | null>,
  view: RefObject<HTMLElement | null>,
  shows: 'projector' | 'still' | number,
) {
  const placed = useRef(false)
  useLayoutEffect(() => {
    if (shows === 'still' && placed.current) return
    placed.current = true
    const root = page.current!
    const box = view.current!
    const apply = () => {
      const canvas = document.querySelector<HTMLElement>('.stage-canvas:not([data-away])')
      const width = document.documentElement.clientWidth
      const height = canvas?.clientHeight || window.innerHeight
      const free = box.getBoundingClientRect()
      const place = placeInside(width, height, free)
      stageHost.place(
        typeof shows === 'number' ? placeInWorld(width, height, free, shows) : place,
        0,
      )
      const { size, left, top } = projectionBox(width, height, place)
      root.style.setProperty('--subject', `${Math.round(size)}px`)
      root.style.setProperty('--subject-left', `${Math.round(left)}px`)
      root.style.setProperty('--subject-top', `${Math.round(top)}px`)
      root.style.setProperty('--subject-x', `${Math.round(free.left + free.width / 2)}px`)
    }
    apply()
    const sizes = new ResizeObserver(apply)
    sizes.observe(box)
    sizes.observe(document.documentElement)
    window.addEventListener('scroll', apply, { passive: true })
    return () => {
      sizes.disconnect()
      window.removeEventListener('scroll', apply)
    }
  }, [page, view, shows])
}
