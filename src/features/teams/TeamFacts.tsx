import { useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { DexEntry } from '../../data/types'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import type { PokemonTypeName } from '../../lib/pokemonTypes'
import { factorOf } from '../../lib/typeChart'
import { dexNumber } from '../../lib/text'
import type { Contender } from '../compare/contender'
import { lookOf } from '../dex/looks'
import { picturesOf } from '../pokemon/pictures'
import { TypeNames } from '../pokemon/TypeNames'
import { useRegister } from '../register/useRegister'
import { gapsOf, hitsOf, suggest } from './balance'
import type { Suggestion } from './balance'

const list = new Intl.ListFormat('es', { type: 'conjunction' })
/** More would be a table, and not something to read to a child */
const SAID = 3
const ALL = Object.keys(TYPE_THEME).length

/** "Pikachu, Mew y 2 Ditto" */
function namesOf(members: Contender[]): string {
  const counts = new Map<string, number>()
  for (const { name } of members) counts.set(name, (counts.get(name) ?? 0) + 1)
  return list.format([...counts].map(([name, count]) => (count > 1 ? `${count} ${name}` : name)))
}

function Type({ type }: { type: PokemonTypeName }) {
  const { label, light } = TYPE_THEME[type]
  return (
    <b className="team-type" style={{ '--light': light } as CSSProperties}>
      {label}
    </b>
  )
}

interface TeamFactsProps {
  entries: DexEntry[]
  team: Contender[]
  /** Absent when the team is not of the visitor */
  onAdd?: (slug: string) => void
  full: boolean
}

/** What the team is good and bad at, only by its types, in words for a child. */
export function TeamFacts({ entries, team, onAdd, full }: TeamFactsProps) {
  const hits = hitsOf(team)
  const gaps = gapsOf(team)
  const found = suggest(
    entries,
    team.map(({ entry, types }) => ({ slug: entry.slug, types })),
  )
  return (
    <>
      <Fact title="¿A quién le pega fuerte?">
        <p className="cmp-say">
          {hits.length === ALL
            ? '¡A todos los tipos!'
            : hits.length
              ? `A ${hits.length} de los ${ALL} tipos.`
              : 'Por ahora, a ningún tipo.'}
        </p>
        {hits.length > 0 && hits.length < ALL && <TypeNames types={hits} />}
      </Fact>

      <Fact title="¿Qué le duele?">
        {gaps.slice(0, SAID).map(({ type, hurt }) => (
          <p key={type} className="team-gap">
            Los ataques de <Type type={type} /> les duelen a {namesOf(hurt.map((i) => team[i]))}, y
            nadie los aguanta.
          </p>
        ))}
        {!gaps.length && (
          <p className="cmp-say">
            {team.length > 1
              ? '¡Buen equipo! Nada les duele a varios sin que alguno lo aguante.'
              : 'Con uno solo todavía no se sabe. Sumá otro.'}
          </p>
        )}
      </Fact>

      {found.length > 0 && (
        <Fact title="¿Quién lo ayudaría?">
          <ul className="team-helpers" role="list">
            {found.map((one) => (
              <Helper key={one.entry.id} {...one} onAdd={onAdd} full={full} />
            ))}
          </ul>
        </Fact>
      )}
      <p className="team-only">
        Esto mira solo los tipos de cada uno. En una pelea de verdad también cuentan el nivel, las
        estadísticas y los ataques que sabe, que pueden ser de otros tipos.
      </p>
    </>
  )
}

function Fact({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cmp-fact">
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function Helper({
  entry,
  why,
  type,
  onAdd,
  full,
}: Suggestion & Pick<TeamFactsProps, 'onAdd' | 'full'>) {
  const [failed, setFailed] = useState(0)
  const veiled = lookOf(entry.id, useRegister()) === 'unknown'
  const source = picturesOf(entry.id)[failed]
  const name = veiled ? `N.º ${dexNumber(entry.id)}` : entry.name
  return (
    <li data-veiled={veiled || undefined}>
      {source && (
        <img
          crossOrigin="anonymous"
          src={source}
          alt=""
          width={512}
          height={512}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(failed + 1)}
        />
      )}
      <h3>
        {name}
        {veiled && <small>Todavía es un secreto</small>}
      </h3>
      <p>
        {why === 'hits' ? (
          <>
            Le pega fuerte a <Type type={type} />, y en tu equipo todavía nadie.
          </>
        ) : factorOf(type, entry.types) ? (
          <>
            Aguanta los ataques de <Type type={type} />.
          </>
        ) : (
          <>
            Los ataques de <Type type={type} /> no le hacen nada.
          </>
        )}
      </p>
      {onAdd && (
        <button type="button" className="control" onClick={() => onAdd(entry.slug)}>
          {full ? 'Cambiar por uno' : 'Sumarlo'}
          <span className="sr-only">: {name}</span>
        </button>
      )}
    </li>
  )
}
