import { useLayoutEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import { Icon } from '../../ui/Icon'
import { TypeNames } from '../pokemon/TypeNames'
import { Face } from './Face'
import { PLACES } from './teams'
import { isSomebody } from './useMembers'
import type { Known } from './useMembers'

interface MateProps {
  one: Exclude<Known, null>
  place: number
  /** One place to the left, or to the right */
  onMove: (step: -1 | 1) => void
  onChange: () => void
  onRemove: () => void
  onClose: () => void
}

/** What can be done with one of the team. Mounted is open. The photo is seen behind. */
export function Mate({ one, place, onMove, onChange, onRemove, onClose }: MateProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const sheet = dialog.current!
    sheet.showModal()
    return () => sheet.close()
  }, [])
  const somebody = isSomebody(one) ? one : null
  const name = somebody?.name ?? 'Alguien que no conocemos'
  const light = { '--light': somebody ? TYPE_THEME[somebody.types[0]].light : '#fff' }
  return (
    <dialog
      ref={dialog}
      className="team-mate"
      aria-labelledby="titulo-integrante"
      style={light as CSSProperties}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The dialog itself is only hit outside its content: on the backdrop
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div>
        <header>
          {somebody && <Face id={somebody.id} />}
          <div>
            <h2 id="titulo-integrante">{name}</h2>
            {somebody && <TypeNames types={somebody.types} plain />}
          </div>
          <button type="button" className="control" aria-label="Cerrar" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <div className="team-move" role="group" aria-label="Moverlo de lugar">
          <button
            type="button"
            className="control"
            aria-label="Mover un lugar a la izquierda"
            aria-disabled={place === 0}
            onClick={() => place > 0 && onMove(-1)}
          >
            <Icon name="left" />
          </button>
          <p role="status">
            Lugar {place + 1} de {PLACES}
            {place === 0 && <small>Es su mundo</small>}
          </p>
          <button
            type="button"
            className="control"
            aria-label="Mover un lugar a la derecha"
            aria-disabled={place === PLACES - 1}
            onClick={() => place < PLACES - 1 && onMove(1)}
          >
            <Icon name="right" />
          </button>
        </div>
        <div className="team-does">
          <button type="button" className="control main" onClick={onChange}>
            <Icon name="swap" />
            Cambiar por otro
          </button>
          <button type="button" className="control" onClick={onRemove}>
            <Icon name="trash" />
            Sacarlo
          </button>
          {somebody && (
            <Link
              className="control"
              viewTransition
              to={`/pokemon/${somebody.entry.slug}${somebody.form ? `?forma=${somebody.form.slug}` : ''}`}
            >
              <Icon name="search" />
              Ver su ficha
            </Link>
          )}
        </div>
      </div>
    </dialog>
  )
}
