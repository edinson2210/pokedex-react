import { memo, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import type { DexEntry } from '../../data/types'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import type { PokemonTypeName } from '../../lib/pokemonTypes'
import { dexNumber } from '../../lib/text'
import type { Look } from './looks'
import { Picture } from './Picture'
import type { RarityName } from './query'

const RARITY_NOTE: Record<RarityName, string> = {
  legendary: 'Legendario',
  mythical: 'Mítico',
  baby: 'Bebé',
}

interface DexCellProps {
  entry: DexEntry
  position: number
  total: number
  top: number
  /** From the middle of the list */
  left: number
  width: number
  value: string | null
  wait: boolean
  subject: boolean
  look: Look
  /** With all of them in colour, the registered ones carry a mark */
  marked: boolean
  /** What the visitor knows already of one that is not registered, from asking for it */
  named: boolean
  askedTypes: PokemonTypeName[]
  onOpen: (id: number) => void
  /** The visitor is about to open it */
  onNear: (id: number) => void
}

export const DexCell = memo(function DexCell(props: DexCellProps) {
  const { entry, position, total, top, left, width, value, wait, subject, onOpen, onNear } = props
  const { look, marked, named, askedTypes } = props
  const veiled = look === 'unknown'
  const [before, setBefore] = useState(look)
  const [filling, setFilling] = useState(false)
  if (before !== look) {
    setBefore(look)
    setFilling(before === 'unknown' && look === 'registered')
  }
  const [first, second = first] = entry.types
  const style = {
    top,
    left: `calc(50% + ${left}px)`,
    width,
    // The colours of the light would tell its types
    '--light': veiled ? 'var(--holo)' : TYPE_THEME[first].light,
    '--rim': veiled ? 'var(--holo)' : TYPE_THEME[second].light,
  } as CSSProperties

  const open = (event: MouseEvent) => {
    // A new tab leaves this page as it is
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey) onOpen(entry.id)
  }

  return (
    <li
      className="dex-cell"
      style={style}
      data-look={look}
      data-filling={filling || undefined}
      aria-setsize={total}
      aria-posinset={position}
      onAnimationEnd={({ animationName }) => animationName === 'dex-fill' && setFilling(false)}
    >
      <Link
        className="dex-link"
        to={`/pokemon/${entry.slug}`}
        viewTransition
        onClick={open}
        onPointerDown={() => onNear(entry.id)}
      >
        <span className="dex-stand">
          <span className="dex-beam" />
          <span className="dex-disc" data-rare={(!veiled && entry.rarity) || undefined} />
          <Picture
            key={entry.id}
            id={entry.id}
            wait={wait}
            subject={subject}
            veiled={veiled}
            filling={filling}
          />
        </span>
        <span className="dex-number">
          {marked && look === 'registered' && <span className="dex-mark" />}
          N.º {dexNumber(entry.id)}
          {value && <b>{value}</b>}
        </span>
        {veiled && !named ? (
          <span className="dex-blank" style={{ '--letters': entry.name.length } as CSSProperties} />
        ) : (
          <span className="dex-name">{entry.name}</span>
        )}
        <span className="dex-types">
          {(veiled ? askedTypes : entry.types).map((type) => (
            <span key={type} style={{ color: TYPE_THEME[type].light }}>
              {TYPE_THEME[type].label}
            </span>
          ))}
          {!veiled && entry.rarity && <span className="sr-only">{RARITY_NOTE[entry.rarity]}</span>}
          {look !== 'registered' && <span className="sr-only">Sin registrar</span>}
        </span>
      </Link>
    </li>
  )
})
