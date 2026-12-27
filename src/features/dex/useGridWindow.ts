import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { keepPlace, placeOf } from './place'
import { gridMetrics, itemAt, layoutDex, positionOf, sectionAt, visibleRange } from './window'
import type { DexLayout } from './window'

/** The window only changes in steps, so most scroll frames render nothing. */
const STEP = 160
/** Pixels per millisecond. Above this, pictures wait: they would leave before they arrive. */
const FAST = 5
const SETTLED_AFTER = 120

function subscribe(changed: () => void) {
  window.addEventListener('scroll', changed, { passive: true })
  window.addEventListener('resize', changed)
  return () => {
    window.removeEventListener('scroll', changed)
    window.removeEventListener('resize', changed)
  }
}
const scrollStep = () => Math.floor(window.scrollY / STEP) * STEP
const viewportHeight = () => window.innerHeight
const jump = (top: number) => window.scrollTo({ top, behavior: 'instant' })

function useFastScroll(): boolean {
  const [fast, setFast] = useState(false)
  useEffect(() => {
    let y = window.scrollY
    let time = performance.now()
    let timer = 0
    const onScroll = () => {
      const now = performance.now()
      const speed = Math.abs(window.scrollY - y) / Math.max(4, now - time)
      y = window.scrollY
      time = now
      if (speed > FAST) setFast(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setFast(false), SETTLED_AFTER)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.clearTimeout(timer)
    }
  }, [])
  return fast
}

interface GridWindow {
  /** Items by section */
  counts: number[]
  headings: boolean
  /** Identifies the entry of the browser history, to find its place again */
  visit: string
  /** Place asked for by a link, when the history has none */
  fallback: number
}

export function useGridWindow({ counts, headings, visit, fallback }: GridWindow) {
  const frame = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ width: 0, top: 0 })
  const scrolled = useSyncExternalStore(subscribe, scrollStep)
  const viewport = useSyncExternalStore(subscribe, viewportHeight)
  const fast = useFastScroll()

  // Width and place of the list in the page, which what is above it can change
  useLayoutEffect(() => {
    const list = frame.current!
    const measure = () => {
      const rect = list.getBoundingClientRect()
      const next = { width: rect.width, top: Math.round(rect.top + window.scrollY) }
      setBox((old) => (old.width === next.width && old.top === next.top ? old : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    // Whatever opens or grows above the list changes the height of the page
    observer.observe(document.body)
    return () => observer.disconnect()
  }, [])

  const layout = useMemo(
    () => layoutDex(counts, gridMetrics(box.width, headings ? undefined : counts[0]), headings),
    [counts, box.width, headings],
  )

  // Runs once the list has its height, before the first paint
  const ready = box.width > 0
  useLayoutEffect(() => {
    if (!ready) return
    jump(placeOf(visit) ?? fallback)
    const keep = () => keepPlace(visit, window.scrollY)
    window.addEventListener('pagehide', keep)
    return () => {
      keep()
      window.removeEventListener('pagehide', keep)
    }
  }, [ready, visit, fallback])

  // When the columns change, the first row on screen stays there
  const before = useRef<{ layout: DexLayout; counts: number[] }>(null)
  useLayoutEffect(() => {
    if (!ready) return
    const old = before.current
    before.current = { layout, counts }
    if (!old || old.counts !== counts || old.layout.columns === layout.columns) {
      return
    }
    const y = window.scrollY
    const first = itemAt(old.layout, y)
    if (first) jump(y + positionOf(layout, first).top - positionOf(old.layout, first).top)
  }, [ready, layout, counts])

  const from = scrolled - box.top
  const ahead = layout.rowHeight * 2
  const range = visibleRange(layout, from - ahead, from + STEP + viewport + ahead)

  /** Puts a section right under the part of the header that stays. */
  const goTo = useCallback(
    (section: number, byKeyboard: boolean) => {
      const header = document.querySelector<HTMLElement>('.device')
      const panel = document.querySelector<HTMLElement>('.dex-panel')?.offsetHeight ?? 0
      const covered =
        panel + (header ? header.offsetHeight + parseFloat(getComputedStyle(header).top) : 0)
      jump(section ? box.top + layout.sections[section].top - covered : 0)
      // The next stop of the Tab key is the first of the section, not the rows kept above it
      const first = `[aria-posinset="${layout.sections[section].first + 1}"]`
      window.setTimeout(() => {
        const item = frame.current?.querySelector<HTMLElement>(first)
        if (byKeyboard) item?.querySelector('a')?.focus({ preventScroll: true })
        else if (item) {
          // With the mouse nothing gets marked: the item only holds the place for Tab
          item.tabIndex = -1
          item.addEventListener('blur', () => item.removeAttribute('tabindex'), { once: true })
          item.focus({ preventScroll: true })
        }
      }, SETTLED_AFTER)
    },
    [box.top, layout],
  )

  return {
    frame,
    layout,
    range: ready ? range : { start: 0, end: 0 },
    section: sectionAt(layout, from + STEP * 2),
    fast,
    goTo,
  }
}
