import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { CHILD } from '../../three/pair'
import { drawChild, SIZE } from '../../three/childShape'
import type { Box, Sight } from '../../three/types'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import { useMedia } from '../../ui/hooks'
import { picturesOf } from '../pokemon/pictures'
import type { Contender } from './contender'
import type { Pair } from './usePair'

/** Pixels of the copy of a picture where its edges are looked for */
const GRID = 96
/** Of the box: what both fill together, and what the small one fills when it is looked at */
const FILL = { far: 0.9, near: 0.52 }
/** As many times bigger, there is a way to go */
const FAR = 2
const GOES_IN = 3600

interface Cut {
  url: string
  /** Of the picture without its transparent margin, in shares of the whole */
  x: number
  y: number
  w: number
  h: number
}

/** The picture and where its drawing is: a margin would make a wrong scale */
function useCut(id: number): Cut | null | 'lost' {
  const [found, setFound] = useState<{ id: number; cut: Cut | 'lost' } | null>(null)
  useEffect(() => {
    let gone = false
    const urls = picturesOf(id)
    const load = (index: number) => {
      const url = urls[index]
      if (!url) return setFound({ id, cut: 'lost' })
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.onload = () => !gone && setFound({ id, cut: cutOf(image, url) })
      image.onerror = () => !gone && load(index + 1)
      image.src = url
    }
    load(0)
    return () => {
      gone = true
    }
  }, [id])
  return found?.id === id ? found.cut : null
}

function cutOf(image: HTMLImageElement, url: string): Cut {
  const whole = { url, x: 0, y: 0, w: 1, h: 1 }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = GRID
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return whole
  context.drawImage(image, 0, 0, GRID, GRID)
  const { data } = context.getImageData(0, 0, GRID, GRID)
  let [x0, x1, y0, y1] = [GRID, 0, GRID, 0]
  for (let i = 0; i < GRID * GRID; i++) {
    if (data[i * 4 + 3] < 100) continue
    const [x, y] = [i % GRID, Math.floor(i / GRID)]
    x0 = Math.min(x0, x)
    x1 = Math.max(x1, x + 1)
    y0 = Math.min(y0, y)
    y1 = Math.max(y1, y + 1)
  }
  if (x1 <= x0) return whole
  return { url, x: x0 / GRID, y: y0 / GRID, w: (x1 - x0) / GRID, h: (y1 - y0) / GRID }
}

/** Metres that its drawing takes */
function sizeOf({ height, long }: Contender, cut: Cut | null | 'lost') {
  const { w, h } = cut && cut !== 'lost' ? cut : { w: 1, h: 1 }
  const metre = height / (long ? Math.max(w, h) : h)
  return { wide: w * metre, high: h * metre }
}

interface FlatProps {
  pair: Pair
  close: boolean
  child: boolean
  onSight: (sight: Sight) => void
}

/** Both without 3D: their pictures, at the same scale, with the same way from one to the other. */
export function Flat({ pair, close, child, onSight }: FlatProps) {
  const [a, b] = pair
  const cuts = [useCut(a.id), useCut(b.id)] as const
  const box = useRef<HTMLDivElement>(null)
  const ground = useRef<HTMLDivElement>(null)
  const [free, setFree] = useState({ width: 1, height: 1 })
  const [kid] = useState(() => drawChild().toDataURL())
  const calm = useMedia('(prefers-reduced-motion: reduce)')

  useLayoutEffect(() => {
    const measure = () => {
      const { clientWidth, clientHeight } = box.current!
      setFree({ width: clientWidth, height: clientHeight })
    }
    measure()
    const sizes = new ResizeObserver(measure)
    sizes.observe(box.current!)
    return () => sizes.disconnect()
  }, [])

  const small = b.height < a.height ? 1 : 0
  const [one, two] = [sizeOf(a, cuts[0]), sizeOf(b, cuts[1])]
  const kidWide = (CHILD * SIZE.width) / SIZE.height
  const gap = Math.max(0.12 * Math.max(one.wide, two.wide), 0.3 * Math.min(one.wide, two.wide))
  const extra = child ? kidWide * 1.1 : 0
  const wide = one.wide + gap + two.wide + extra
  const high = Math.max(one.high, two.high, child ? CHILD : 0)
  const metre = FILL.far * Math.min(free.width / wide, free.height / high)
  const own = small ? two : one
  const near = FILL.near * Math.min(free.width / own.wide, free.height / own.high)
  const far = near / metre > FAR
  const zoom = close && far ? near / metre : 1

  // Pixels from the left and from the ground, before any zoom
  const start = (free.width - wide * metre) / 2 + (small === 0 ? extra * metre : 0)
  const places = [start, start + (one.wide + gap) * metre]
  const kidAt =
    small === 0 ? start - extra * metre : places[1] + two.wide * metre + 0.1 * metre * kidWide
  const middle = places[small] + (own.wide * metre) / 2
  const ready = cuts.every((cut) => cut !== null)

  // Every second as many times bigger, and not as many pixels
  const last = useRef({ zoom: 1, x: 0 })
  useLayoutEffect(() => {
    const layer = ground.current!
    const goal = { zoom, x: zoom === 1 ? 0 : free.width / 2 - middle }
    const from = last.current
    last.current = goal
    layer.style.transformOrigin = `${middle}px 100%`
    const at = (t: number) => {
      const now = from.zoom * (goal.zoom / from.zoom) ** t
      const k = goal.zoom === from.zoom ? t : (now - from.zoom) / (goal.zoom - from.zoom)
      return { transform: `translateX(${from.x + (goal.x - from.x) * k}px) scale(${now})` }
    }
    Object.assign(layer.style, at(1))
    if (calm || !ready || goal.zoom === from.zoom) return
    const frames = Array.from({ length: 41 }, (_, i) => at(i / 40))
    const moving = layer.animate(frames, { duration: GOES_IN, easing: 'ease-in-out' })
    return () => moving.cancel()
  }, [zoom, middle, free.width, calm, ready])

  // The marks follow it as they follow the stage
  const tell = useRef(onSight)
  useEffect(() => {
    tell.current = onSight
  })
  useEffect(() => {
    let frame = 0
    const lost = cuts.map((cut) => cut === 'lost')
    const look = () => {
      frame = requestAnimationFrame(look)
      const [first, second, third] = [...ground.current!.children].map((element): Box =>
        element.getBoundingClientRect(),
      )
      const scale = ground.current!.getBoundingClientRect().width / Math.max(1, free.width)
      tell.current({
        boxes: [lost[0] ? null : first, lost[1] ? null : second],
        child: child ? third : null,
        small,
        far,
        at: zoom > 1 || scale > near / metre / 2 ? Number(scale < near / metre / 2) : 1,
        real: ready,
      })
    }
    frame = requestAnimationFrame(look)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, cuts[0], cuts[1], child, small, far, zoom, free.width, near, metre])

  const light = { '--light': TYPE_THEME[a.types[0]].light } as CSSProperties
  return (
    <div className="cmp-flat" style={light} data-ready={ready || undefined} aria-hidden="true">
      <div ref={box}>
        <div ref={ground} className="cmp-flat-ground">
          {pair.map((one, side) => {
            const cut = cuts[side]
            const size = side ? two : { ...sizeOf(a, cuts[0]) }
            const style = {
              left: places[side],
              width: size.wide * metre,
              height: size.high * metre,
            }
            return (
              <span key={side} style={style}>
                {cut && cut !== 'lost' && (
                  <img
                    crossOrigin="anonymous"
                    src={cut.url}
                    alt=""
                    draggable={false}
                    style={{
                      width: `${100 / cut.w}%`,
                      height: `${100 / cut.h}%`,
                      left: `${(-cut.x / cut.w) * 100}%`,
                      top: `${(-cut.y / cut.h) * 100}%`,
                    }}
                    data-name={one.slug}
                  />
                )}
              </span>
            )
          })}
          <span
            className="cmp-flat-kid"
            data-on={child || undefined}
            style={{
              left: kidAt,
              width: kidWide * metre,
              height: CHILD * metre,
              backgroundImage: `url(${kid})`,
            }}
          />
        </div>
      </div>
    </div>
  )
}
