import { memo } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import type { DexEntry } from '../../data/types'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import { dexNumber } from '../../lib/text'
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
  onOpen: (id: number) => void
  /** The visitor is about to open it */
  onNear: (id: number) => void
}

export const DexCell = memo(function DexCell(props: DexCellProps) {
  const { entry, position, total, top, left, width, value, wait, subject, onOpen, onNear } = props
  const [first, second = first] = entry.types
  const style = {
    top,
    left: `calc(50% + ${left}px)`,
    width,
    '--light': TYPE_THEME[first].light,
    '--rim': TYPE_THEME[second].light,
  } as CSSProperties

  const open = (event: MouseEvent) => {
    // A new tab leaves this page as it is
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey) onOpen(entry.id)
  }

  return (
    <li className="dex-cell" style={style} aria-setsize={total} aria-posinset={position}>
      <Link
        className="dex-link"
        to={`/pokemon/${entry.slug}`}
        viewTransition
        onClick={open}
        onPointerDown={() => onNear(entry.id)}
      >
        <span className="dex-stand">
          <span className="dex-beam" />
          <span className="dex-disc" data-rare={entry.rarity ?? undefined} />
          <Picture key={entry.id} id={entry.id} wait={wait} subject={subject} />
        </span>
        <span className="dex-number">
          N.º {dexNumber(entry.id)}
          {value && <b>{value}</b>}
        </span>
        <span className="dex-name">{entry.name}</span>
        <span className="dex-types">
          {entry.types.map((type) => (
            <span key={type} style={{ color: TYPE_THEME[type].light }}>
              {TYPE_THEME[type].label}
            </span>
          ))}
          {entry.rarity && <span className="sr-only">{RARITY_NOTE[entry.rarity]}</span>}
        </span>
      </Link>
    </li>
  )
})
