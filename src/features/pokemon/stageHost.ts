// The one 3D stage of the app and its canvas, which outlive the page that uses them. React only
// reads its state: the canvas lives behind the page, out of the tree.
import { patiently } from '../../data/patience'
import type { Phase, ShowOptions, Sight, Stage, Subject, TeamSight } from '../../three/types'
import type { Placement } from './placement'

export interface HostState {
  /** unavailable: there is no 3D here, or its code did not arrive */
  status: 'starting' | 'ready' | 'unavailable'
  /** Name given to what is on screen, and how far it got */
  shown: string | null
  phase: Phase
}

const load = () => import('../../three/stage')
/** Asks for the code before it is needed. Without it, entering asks again. */
export const preloadStage = () => void load().catch(() => {})

/** Longest that the stage takes to go back from an open world to the projector */
const FOLDS_IN = 1900
/** The code of the stage gives no sign while it comes, so it gets longer than a file that does */
const CODE_IN = 60_000
/** The page transition runs first: creating or resizing the stage blocks for a moment */
const AFTER_TRANSITION = 420
/** The last subject leaves an already folded projector */
const LEAVES_IN = 320

/** lead: seconds for the picture of the list to go into the projector */
type Shown = ShowOptions & { stopAt: 'hologram' | 'world' }

let state: HostState = { status: 'starting', shown: null, phase: 'loading' }
const listeners = new Set<() => void>()
function update(next: Partial<HostState>) {
  state = { ...state, ...next }
  for (const listener of listeners) listener()
}

let canvas: HTMLCanvasElement | null = null
let stage: Stage | null = null
let starting = false
let inside = false
let covered = false
/** Somebody else is drawing, and it has to wait as it is */
let held = false
let foldedAt = 0
let timer = 0
let revealTimer = 0
let last: ({ name: string; subject: Subject } & Shown) | null = null
let placement: Placement = { x: 0, y: 0, zoom: 1 }
let progress = 0
let childShown = false
const watchers = new Set<(sight: Sight) => void>()
const teamWatchers = new Set<(sight: TeamSight) => void>()

/** The phase only reaches the page if the stage goes on drawing until it gets there */
const arrived = () => state.phase === 'error' || (last !== null && state.phase === last.stopAt)
const refreshPause = () => stage?.pause(document.hidden || held || (inside && covered && arrived()))

async function start() {
  if (stage || starting) return
  starting = true
  try {
    const { createStage } = await patiently(load, undefined, CODE_IN)
    if (!inside) return
    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.className = 'stage-canvas'
      canvas.setAttribute('aria-hidden', 'true')
      document.body.prepend(canvas)
    }
    stage = createStage(canvas)
    stage.onPhase((phase) => {
      update({ phase })
      if (covered) refreshPause()
    })
    stage.onSight((sight) => {
      for (const watcher of watchers) watcher(sight)
    })
    stage.onTeam((sight) => {
      for (const watcher of teamWatchers) watcher(sight)
    })
    stage.child(childShown)
    document.addEventListener('visibilitychange', refreshPause)
    stage.frame(placement)
    stage.scroll(progress)
    update({ status: 'ready' })
    refreshPause()
    reveal(120)
    if (last) project()
  } catch (error) {
    console.warn('There is no 3D stage', error)
    update({ status: 'unavailable' })
  } finally {
    starting = false
  }
}

function reveal(delay: number) {
  window.clearTimeout(revealTimer)
  revealTimer = window.setTimeout(() => {
    if (inside && canvas) canvas.dataset.on = ''
  }, delay)
}

function project() {
  if (!stage || !last) return
  const { name, subject, ...options } = last
  void stage.show(subject, options)
  update({ shown: name })
  refreshPause()
}

export const stageHost = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
  read: () => state,

  /** The page is on screen. Safe to call again after `leave`, at any moment. */
  enter() {
    inside = true
    document.documentElement.dataset.stage = ''
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      if (!stage) return void start()
      if (canvas) delete canvas.dataset.away
      refreshPause()
      reveal(Math.max(LEAVES_IN, foldedAt - performance.now()))
    }, AFTER_TRANSITION)
  },

  /** Back to the list: folds the world unseen, in a tiny canvas, and then stops drawing. */
  leave() {
    inside = covered = false
    last = null
    delete document.documentElement.dataset.stage
    window.clearTimeout(timer)
    window.clearTimeout(revealTimer)
    if (!stage || !canvas) return
    delete canvas.dataset.on
    canvas.dataset.away = ''
    stage.go('hologram')
    foldedAt = performance.now() + FOLDS_IN
    refreshPause()
    timer = window.setTimeout(() => stage?.pause(true), FOLDS_IN)
  },

  show(name: string, subject: Subject, options: Shown) {
    last = { name, subject, ...options }
    project()
  },

  /** Somebody who may come next. It is only to save time, so it never fails. */
  preload(subject: Subject) {
    if (inside) stage?.preload(subject).catch(() => {})
  },

  go(stopAt: 'hologram' | 'world') {
    if (last) last.stopAt = stopAt
    stage?.go(stopAt)
    refreshPause()
  },

  place(next: Placement, scrolled: number) {
    placement = next
    progress = scrolled
    stage?.frame(next)
    stage?.scroll(scrolled)
  },

  /** With two of them. See the same names in Stage. */
  look: (at: 'small' | 'both') => stage?.look(at),
  child(shown: boolean) {
    childShown = shown
    stage?.child(shown)
  },
  onSight(watcher: (sight: Sight) => void) {
    watchers.add(watcher)
    return () => void watchers.delete(watcher)
  },
  /** With a team */
  onTeam(watcher: (sight: TeamSight) => void) {
    teamWatchers.add(watcher)
    return () => void teamWatchers.delete(watcher)
  },

  /** Stops it where it is, and lets it go on from there */
  hold(value: boolean) {
    held = value
    refreshPause()
  },

  /** Nothing of the canvas can be seen */
  cover(value: boolean) {
    if (value === covered) return
    covered = value
    refreshPause()
  },
}
