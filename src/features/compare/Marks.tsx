import { useEffect, useRef } from 'react'
import type { Box, Sight } from '../../three/types'
import { CHILD } from '../../three/pair'
import type { Pair } from './usePair'
import { length } from './words'

/** Pixels under which somebody has to be pointed at to be found */
const LOST = 30
/** Pixels between a body and its measure */
const APART = { side: 7, under: 16 }
/** Half of the ends of a line, and pixels between it and a number that is not on it */
const LINE = { half: 9, apart: 6 }
/** Of the way of the camera: from here on the big one is in the picture, and can be told */
const SEEN = 0.66
/** The number of a measure never touches the edge */
const EDGE = 10

export type Watch = (listener: (sight: Sight) => void) => () => void

interface MarksProps {
  pair: Pair
  watch: Watch
  /** Where they may be written: under the lid and over the keys */
  view: React.RefObject<HTMLElement | null>
  /** The camera is beside the small one, or it is not */
  onClose: (close: boolean) => void
  /** There is a way between the small one and both */
  onFar: (far: boolean) => void
  /** Wants to see the small one */
  onFind: () => void
}

const clamp = (value: number, least: number, most: number) =>
  Math.min(Math.max(least, most), Math.max(least, value))

/**
 * What the Pokedex writes over the world: how much each one measures, and where the small one is
 * when it cannot be seen. It follows the drawing, so it is moved by hand and never by React.
 */
export function Marks({ pair, watch, view, onClose, onFar, onFind }: MarksProps) {
  const layer = useRef<HTMLDivElement>(null)
  const rules = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)]
  const [first, second] = rules
  const spot = useRef<HTMLButtonElement>(null)
  const gone = [useRef<HTMLParagraphElement>(null), useRef<HTMLParagraphElement>(null)]
  const child = useRef<HTMLSpanElement>(null)
  const latest = useRef({ onClose, onFar })
  useEffect(() => {
    latest.current = { onClose, onFar }
  })
  const longs = `${pair[0].long} ${pair[1].long}`

  useEffect(() => {
    let close: boolean | null = null
    let far: boolean | null = null
    const [isLong, isLongToo] = longs.split(' ').map((one) => one === 'true')
    const move = (element: HTMLElement | null, x: number, y: number) => {
      if (element) element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
    }
    const show = (element: HTMLElement | null, on: boolean) => {
      if (element && (element.dataset.on !== undefined) !== on) {
        if (on) element.dataset.on = ''
        else delete element.dataset.on
      }
    }

    const ruleOf = (
      element: HTMLElement | null,
      box: Box | null,
      side: number,
      long: boolean,
      /** The child is where its measure would go */
      taken: boolean,
    ) => {
      if (!element) return
      const free = view.current!.getBoundingClientRect()
      const width = document.documentElement.clientWidth
      const own = element.firstElementChild as HTMLElement
      if (!box) return show(element, false)
      own.style.transform = ''
      // For the checks: what no number may cover
      const body = [box.left, box.top, box.right, box.bottom].map(Math.round).join()
      if (element.dataset.body !== body) element.dataset.body = body
      const size = long ? box.right - box.left : box.bottom - box.top
      // Whoever does not fit in the picture is measured when it does
      const whole = long
        ? box.left > -40 && box.right < width + 40
        : box.top > free.top - 60 && box.bottom < free.bottom + 60
      // A line shorter than its own number says nothing: then the number goes at its feet
      const under = !long && (taken || size < LOST)
      const wide = box.right - box.left
      show(element, Math.max(size, wide) >= LOST && whole)
      element.toggleAttribute('data-under', under)
      if (under) {
        element.style.height = '0px'
        return move(
          element,
          (box.left + box.right) / 2,
          Math.min(box.bottom + 22, free.bottom + 20),
        )
      }
      if (long) {
        element.style.width = `${size.toFixed(1)}px`
        move(element, box.left, Math.min(box.bottom + APART.under, free.bottom + 8))
        return
      }
      element.style.height = `${size.toFixed(1)}px`
      const half = own.offsetWidth / 2
      const x = side < 0 ? box.left - APART.side - half : box.right + APART.side + half
      const inside = clamp(x, EDGE + half, width - EDGE - half)
      if (Math.abs(inside - x) < 1) return move(element, x, box.top)

      // There is no room beside the body for the number: only the line stays there
      const reach = APART.side + LINE.half
      const line = clamp(
        side < 0 ? box.left - reach : box.right + reach,
        LINE.half + 2,
        width - LINE.half - 2,
      )
      const tall = own.offsetHeight
      const over = box.top - LINE.apart - tall >= free.top - EDGE
      const away = (size + tall) / 2 + LINE.apart
      const across = clamp(line, EDGE + half, width - EDGE - half) - line
      own.style.transform = `translate(calc(-50% + ${across.toFixed(1)}px), calc(-50% + ${(over ? -away : away).toFixed(1)}px))`
      move(element, line, box.top)
    }

    return watch((sight) => {
      const { boxes, small, real } = sight
      const isClose = sight.far && sight.at < SEEN
      if (close !== isClose) latest.current.onClose((close = isClose))
      if (far !== sight.far) latest.current.onFar((far = sight.far))
      const here = layer.current
      if (!here) return
      show(here, real)
      if (!real) return
      const kid = sight.child
      // From beside the small one, the ends of the big one are nowhere
      const seen = (side: number) => (side !== small && isClose ? null : boxes[side])
      ruleOf(first.current, seen(0), -1, isLong, kid !== null && small === 0)
      ruleOf(second.current, seen(1), 1, isLongToo, kid !== null && small === 1)

      boxes.forEach((box, side) => {
        const element = gone[side].current
        show(element, box === null)
        if (box) return
        const free = view.current!.getBoundingClientRect()
        move(element, free.left + free.width * (side ? 0.85 : 0.15), free.bottom)
      })

      const own = boxes[small]
      const size = own ? Math.max(own.bottom - own.top, own.right - own.left) : LOST
      const lost = own !== null && size < LOST
      show(spot.current, lost)
      if (own && spot.current) {
        const x = (own.left + own.right) / 2
        move(spot.current, x, (own.top + own.bottom) / 2)
        // Its name goes to the side that has room
        const words = spot.current.lastElementChild as HTMLElement
        const half = words.offsetWidth / 2
        const width = document.documentElement.clientWidth
        const aside = clamp(x, EDGE + half, width - EDGE - half) - x
        words.style.transform = `translateX(calc(-50% + ${aside.toFixed(1)}px))`
      }
      show(child.current, kid !== null && kid.bottom - kid.top > 56)
      if (kid) move(child.current, (kid.left + kid.right) / 2, kid.top - 8)
    })
    // The refs never change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watch, longs, view])

  const small = pair[1].height < pair[0].height ? pair[1] : pair[0]
  return (
    <div ref={layer} className="cmp-marks">
      {pair.map((one, side) => (
        <div
          key={side}
          ref={rules[side]}
          className="cmp-rule"
          data-long={one.long || undefined}
          data-side={side}
          aria-hidden="true"
        >
          <span>{length(one.height)}</span>
        </div>
      ))}
      {pair.map((one, side) => (
        <p key={side} ref={gone[side]} className="cmp-gone">
          No pudimos traer a {one.name}
        </p>
      ))}
      <span ref={child} className="cmp-kid" aria-hidden="true">
        {length(CHILD)}
      </span>
      <button
        ref={spot}
        type="button"
        className="cmp-spot"
        aria-label={`${small.name} está acá: verlo de cerca`}
        onClick={onFind}
      >
        <i />
        <span>
          {small.entry.name} <b>{length(small.height)}</b>
        </span>
      </button>
    </div>
  )
}
