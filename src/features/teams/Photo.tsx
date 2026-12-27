import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { rowsOf } from '../../three/team'
import type { TeamSight } from '../../three/types'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import { useMedia } from '../../ui/hooks'
import type { Contender } from '../compare/contender'
import { isGiant } from '../pokemon/bodies'
import { stageHost } from '../pokemon/stageHost'
import { Face } from './Face'

/** Pixels that a finger may move and still be pressing */
const STILL = 10

interface PhotoProps {
  team: readonly (Contender | null)[]
  /** There is no 3D */
  flat: boolean
  /** Places of those that are seen in the world, with spaces between them */
  onHere: (places: string) => void
  onPress: (place: number) => void
}

/** What goes over the stage: the marks of those that are coming, and pressing one to change it. */
export function Photo({ team, flat, onHere, onPress }: PhotoProps) {
  const layer = useRef<HTMLDivElement>(null)
  const latest = useRef({ onHere, onPress })
  useEffect(() => {
    latest.current = { onHere, onPress }
  })

  useEffect(() => {
    if (flat) return
    let sight: TeamSight | null = null
    let here: string | null = null
    const leave = stageHost.onTeam((now) => {
      sight = now
      const marks = layer.current?.children
      if (!marks) return
      now.spots.forEach((spot, place) => {
        const mark = marks[place] as HTMLElement | undefined
        if (!mark) return
        const state = spot && now.real && spot.state !== 'there' ? spot.state : 'none'
        if (mark.dataset.state !== state) mark.dataset.state = state
        if (!spot) return void delete mark.dataset.where
        // For the checks, which look at whether they are in the picture
        const box = [spot.left, spot.top, spot.right, spot.bottom].map(
          (side) => Math.round(side / 4) * 4,
        )
        const where = `${spot.state} ${box.join(' ')} ${spot.row}`
        if (mark.dataset.where !== where) mark.dataset.where = where
        if (state === 'none') return
        const x = (spot.left + spot.right) / 2
        mark.style.transform = `translate(${x.toFixed(1)}px, ${spot.bottom.toFixed(1)}px)`
      })
      const there = now.real
        ? now.spots.flatMap((spot, place) => (spot?.state === 'there' ? [place] : [])).join(' ')
        : ''
      if (there !== here) latest.current.onHere((here = there))
    })

    // The canvas is out of the page, and a press that turns them is not for one of them
    let from = { x: 0, y: 0 }
    const down = ({ clientX: x, clientY: y }: PointerEvent) => (from = { x, y })
    const press = ({ target, clientX: x, clientY: y }: MouseEvent) => {
      if (!(target instanceof HTMLCanvasElement) || !sight?.real) return
      if (Math.hypot(x - from.x, y - from.y) > STILL) return
      const [hit] = sight.spots
        .flatMap((spot, place) => (spot ? [{ spot, place }] : []))
        .filter(({ spot }) => {
          const { left, right, top, bottom } = spot
          return x > left && x < right && y > top - 8 && y < bottom + 8
        })
        // Those in front, and the nearest to the finger
        .sort((a, b) => b.spot.row - a.spot.row || away(a.spot, x) - away(b.spot, x))
      if (hit) latest.current.onPress(hit.place)
    }
    document.addEventListener('pointerdown', down)
    document.addEventListener('click', press)
    return () => {
      leave()
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('click', press)
    }
  }, [flat])

  if (flat) return <Pictures team={team} onHere={onHere} />
  return (
    <div ref={layer} className="team-marks" aria-hidden="true">
      {team.map((one, place) => (
        <span key={place} className="team-mark">
          <i />
          <b>{one && `Viene ${one.name}`}</b>
          <b>{one && `No pudimos traer a ${one.name}`}</b>
        </span>
      ))}
    </div>
  )
}

const away = ({ left, right }: { left: number; right: number }, x: number) =>
  Math.abs((left + right) / 2 - x)

/** Share of its row that somebody of those metres takes. Softened, as in the photo. */
const sizeOf = ({ height, slug }: Contender) =>
  isGiant(slug) ? 1 : Math.min(0.86, Math.max(0.5, 0.64 + 0.1 * Math.log(height)))

const highOf = (row: { one: Contender }[]) => Math.max(...row.map(({ one }) => sizeOf(one)))

/** The photo without 3D: their pictures in the same rows. */
function Pictures({ team, onHere }: Pick<PhotoProps, 'team' | 'onHere'>) {
  const upright = useMedia('(max-aspect-ratio: 1/1)')
  const rows = useMemo(() => {
    const all = team
      .flatMap((one, place) => (one ? [{ one, place }] : []))
      .sort((a, b) => sizeOf(b.one) - sizeOf(a.one))
    return rowsOf(all.length, upright).map((count) =>
      all.splice(0, count).sort((a, b) => a.place - b.place),
    )
  }, [team, upright])
  const places = team.flatMap((one, place) => (one ? [place] : [])).join(' ')
  const [shown, setShown] = useState('')
  useEffect(() => {
    if (shown === places) return
    setShown(places)
    onHere(places)
  }, [shown, places, onHere])
  const first = team.find((one) => one !== null)
  const light = { '--light': TYPE_THEME[first?.types[0] ?? 'normal'].light } as CSSProperties
  return (
    <div className="cmp-flat team-flat" data-ready style={light} aria-hidden="true">
      <div>
        {rows.map((row, i) => (
          <p key={i} style={{ flexGrow: highOf(row) }}>
            {row.map(({ one, place }) => (
              <span
                key={place}
                style={{
                  height: `${(sizeOf(one) / highOf(row)) * 100}%`,
                  flexBasis: `${96 / Math.max(2, row.length)}%`,
                }}
              >
                <Face key={one.id} id={one.id} />
              </span>
            ))}
          </p>
        ))}
      </div>
    </div>
  )
}
