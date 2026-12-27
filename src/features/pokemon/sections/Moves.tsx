import { useState } from 'react'
import type { CSSProperties } from 'react'
import type { DexDetail, MoveBook } from '../../../data/types'
import { TYPE_THEME } from '../../../lib/pokemonTypes'
import type { PokemonTypeName } from '../../../lib/pokemonTypes'
import { selectMoves, typesIn, waysIn } from '../moves'
import type { MoveSort, Way } from '../moves'
import { Section } from '../Section'

const WAYS: Record<Way, string> = {
  level: 'Por nivel',
  machine: 'Con máquina',
  egg: 'Por crianza',
  tutor: 'Con tutor',
}
const KINDS = { physical: 'Físico', special: 'Especial', status: 'De estado' }
const FIRST = 8

interface MovesProps {
  moves: DexDetail['moves']
  from: string
  book: MoveBook
  /** The data is of the usual form, and the page is showing another */
  borrowed: string | null
}

export function Moves({ moves, from, book, borrowed }: MovesProps) {
  const ways = waysIn(moves)
  const [way, setWay] = useState<Way>('level')
  const [type, setType] = useState<PokemonTypeName | null>(null)
  const [sort, setSort] = useState<MoveSort>('level')
  const [all, setAll] = useState(false)
  if (!ways.length) return null

  const how = ways.some((one) => one.how === way) ? way : ways[0].how
  const types = typesIn(moves, book, how)
  const wanted = type && types.includes(type) ? type : null
  const order = sort === 'level' && how !== 'level' ? 'name' : sort
  const rows = selectMoves(moves, book, { how, type: wanted, sort: order })
  const shown = all ? rows : rows.slice(0, FIRST)
  const hiddenCount = rows.length - shown.length

  return (
    <Section
      id="movimientos"
      title="Movimientos"
      lead={
        borrowed
          ? `Los que aprende ${borrowed} en su forma habitual, en ${from}.`
          : `Los que aprende en ${from}.`
      }
    >
      <div className="move-tools">
        <div role="group" aria-label="Cómo lo aprende">
          {ways.map((one) => (
            <button
              key={one.how}
              type="button"
              className="control"
              aria-pressed={one.how === how}
              onClick={() => setWay(one.how)}
            >
              {WAYS[one.how]} <small>{one.count}</small>
            </button>
          ))}
        </div>
        <label>
          Tipo
          <select
            className="control"
            value={wanted ?? ''}
            onChange={(event) => setType((event.target.value || null) as PokemonTypeName | null)}
          >
            <option value="">Todos</option>
            {types.map((one) => (
              <option key={one} value={one}>
                {TYPE_THEME[one].label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Orden
          <select
            className="control"
            value={order}
            onChange={(event) => setSort(event.target.value as MoveSort)}
          >
            {how === 'level' && <option value="level">Nivel</option>}
            <option value="power">Potencia</option>
            <option value="name">Nombre</option>
          </select>
        </label>
      </div>

      {/* Not a real table: its rows could not be skipped while they are out of the screen */}
      <div
        className="moves"
        role="table"
        aria-label={`Movimientos: ${WAYS[how].toLowerCase()}`}
        aria-rowcount={rows.length + 1}
        data-levels={how === 'level' || undefined}
      >
        <div role="rowgroup">
          <div role="row" className="moves-head">
            {how === 'level' && <span role="columnheader">Nivel</span>}
            <span role="columnheader">Movimiento</span>
            <span role="columnheader">Potencia</span>
            <span role="columnheader">Precisión</span>
            <span role="columnheader">PP</span>
          </div>
        </div>
        <div role="rowgroup">
          {shown.map((row) => (
            <div
              key={`${row.id} ${row.level}`}
              role="row"
              className="move"
              style={{ '--light': TYPE_THEME[row.type].light } as CSSProperties}
            >
              {how === 'level' && (
                <span role="cell" className="move-level">
                  {row.level || <small>Al evolucionar</small>}
                </span>
              )}
              <span role="cell" className="move-name">
                <b>{row.name}</b>
                <span className="move-kind">
                  <em>{TYPE_THEME[row.type].label}</em> {KINDS[row.kind]}
                </span>
                {row.text && <span className="move-text">{row.text}</span>}
              </span>
              <Figure name="Potencia" value={row.power} />
              <Figure name="Precisión" value={row.accuracy} unit=" %" />
              <Figure name="PP" value={row.pp} />
            </div>
          ))}
        </div>
      </div>
      {(hiddenCount > 0 || (all && rows.length > FIRST)) && (
        <button type="button" className="control more" onClick={() => setAll(!all)}>
          {all ? 'Ver menos' : `Ver los ${hiddenCount} que faltan`}
        </button>
      )}
      <p className="sr-only" role="status">
        {rows.length} movimientos
      </p>
    </Section>
  )
}

function Figure({ name, value, unit = '' }: { name: string; value: number | null; unit?: string }) {
  return (
    <span
      role="cell"
      className="move-figure"
      data-name={name}
      data-none={value === null || undefined}
    >
      {value === null ? <span aria-label="No tiene">–</span> : `${value}${unit}`}
    </span>
  )
}
