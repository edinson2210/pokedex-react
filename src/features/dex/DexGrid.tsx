import { useCallback, useState } from 'react'
import type { RefObject } from 'react'
import { loadDetail } from '../../data/load'
import type { DexEntry } from '../../data/types'
import { regionName } from '../../lib/regions'
import type { Registered } from '../register/register'
import { DexCell } from './DexCell'
import { countSeen, lookOf, showsNames } from './looks'
import { keepSubject, lastSubject } from './place'
import type { DexQuery } from './query'
import { sortedValue } from './select'
import { positionOf } from './window'
import type { DexLayout } from './window'

interface DexGridProps {
  frame: RefObject<HTMLDivElement | null>
  entries: DexEntry[]
  query: DexQuery
  seen: Registered['seen']
  /** All in colour, registered or not */
  all: boolean
  headings: boolean
  layout: DexLayout
  range: { start: number; end: number }
  wait: boolean
}

export function DexGrid(props: DexGridProps) {
  const { frame, entries, query, seen, all, headings, layout, range, wait } = props
  const named = showsNames(query)
  const [subject, setSubject] = useState(lastSubject)
  const [focused, setFocused] = useState<number | null>(null)
  const open = useCallback((id: number) => {
    keepSubject(id)
    setSubject(id)
  }, [])

  // Between pressing and letting go there is time to ask for the page, its data and the 3D
  const near = useCallback((id: number) => {
    loadDetail(id).catch(() => {})
    import('../pokemon/stageHost').then(
      ({ preloadStage }) => preloadStage(),
      () => {},
    )
  }, [])

  const cell = (index: number) => {
    const entry = entries[index]
    const { top, column } = positionOf(layout, index)
    return (
      <DexCell
        key={entry.id}
        entry={entry}
        position={index + 1}
        total={entries.length}
        top={top}
        left={Math.round((column - layout.columns / 2) * layout.cellWidth)}
        width={layout.cellWidth}
        value={sortedValue(entry, query.sort)}
        wait={wait}
        subject={entry.id === subject}
        look={lookOf(entry.id, { seen, all })}
        marked={all}
        named={named}
        askedTypes={query.types}
        onOpen={open}
        onNear={near}
      />
    )
  }

  // The focused one stays even far away, or the keyboard would lose its place
  const pinned = focused === null ? -1 : entries.findIndex((entry) => entry.id === focused)
  const indexes = Array.from({ length: range.end - range.start }, (_, at) => range.start + at)
  if (pinned >= 0 && pinned < range.start) indexes.unshift(pinned)
  if (pinned >= range.end) indexes.push(pinned)

  return (
    <div
      ref={frame}
      className="dex-frame"
      style={{ height: layout.height, '--image': `${layout.image}px` } as React.CSSProperties}
    >
      {headings &&
        layout.sections
          .map((section, index) => ({ ...section, name: regionName(index + 1) }))
          .filter(({ first, count }) => first < range.end && first + count > range.start)
          .map(({ first, count, top, name }) => (
            <h2 key={name} className="dex-heading" style={{ top, height: layout.headHeight }}>
              {name}
              <span>
                {countSeen(entries.slice(first, first + count), seen)} de {count} registrados
              </span>
            </h2>
          ))}
      <ul
        aria-label="Pokémon"
        // Safari drops the list role when the markers are gone
        role="list"
        onFocus={(event) => {
          const item = event.target.closest('li')
          if (item) setFocused(entries[Number(item.ariaPosInSet) - 1]?.id ?? null)
        }}
        onBlur={() => setFocused(null)}
      >
        {indexes.map(cell)}
      </ul>
    </div>
  )
}
