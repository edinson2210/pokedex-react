import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import { loadDetail } from '../../data/load'
import type { DexEntry, DexForm, ModelBook } from '../../data/types'
import { TYPE_THEME } from '../../lib/pokemonTypes'
import { dexNumber, fold } from '../../lib/text'
import { Icon } from '../../ui/Icon'
import { lookOf } from '../dex/looks'
import { numberIn } from '../dex/select'
import { kindOf } from '../pokemon/bodies'
import { starsFirst } from '../pokemon/forms'
import { picturesOf } from '../pokemon/pictures'
import { register, useRegister } from '../register/useRegister'
import { fullName } from './address'
import { searchDex } from './search'

interface PickerProps {
  entries: DexEntry[]
  book: ModelBook
  /** What it asks */
  title: string
  /** Name in the address of the one that is there now */
  current: string | null
  onChoose: (slug: string) => void
  onClose: () => void
}

/** Chooses one of them: its species first and then, when it has them, its form. Mounted is open. */
export function Picker({ entries, book, title, current, onChoose, onClose }: PickerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLUListElement>(null)
  const [text, setText] = useState('')
  const [asked, setAsked] = useState<DexEntry | null>(null)
  const [forms, setForms] = useState<{ entry: DexEntry; forms: DexForm[] } | null>(null)
  const registered = useRegister()
  const wanted = useDeferredValue(text)
  const found = useMemo(() => searchDex(entries, wanted), [entries, wanted])
  // As in the list: whoever writes a name knows it already
  const named = fold(wanted) !== '' && numberIn(wanted) === null

  useLayoutEffect(() => {
    const sheet = dialog.current!
    sheet.showModal()
    // On a phone the keyboard would cover the pictures before anybody has seen them
    const typing = window.matchMedia('(pointer: fine)').matches
    ;(typing ? field.current : heading.current)?.focus()
    return () => sheet.close()
  }, [])

  useEffect(() => {
    if (!asked) return
    let gone = false
    loadDetail(asked.id).then(
      ({ forms: own }) => {
        if (gone) return
        if (own.length) setForms({ entry: asked, forms: starsFirst(own, book) })
        else onChoose(asked.slug)
      },
      // Better the usual one than nobody
      () => !gone && onChoose(asked.slug),
    )
    return () => {
      gone = true
    }
    // Only when somebody else is asked for
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked])

  useEffect(() => {
    if (forms) heading.current?.focus()
  }, [forms])

  /** The arrows go through the pictures by where they are */
  const walk = (event: KeyboardEvent) => {
    const { key: pressed } = event
    const buttons = [...(results.current?.querySelectorAll('button') ?? [])]
    if (!buttons.length) return
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (at < 0) {
      if (pressed !== 'ArrowDown') return
      event.preventDefault()
      return buttons[0].focus()
    }
    const top = buttons[0].getBoundingClientRect().top
    const next = buttons.findIndex((one) => one.getBoundingClientRect().top > top + 4)
    const columns = next < 0 ? buttons.length : next
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[pressed]
    if (!step) return
    event.preventDefault()
    if (at + step < 0) field.current?.focus()
    else buttons[Math.min(buttons.length - 1, at + step)].focus()
  }

  const veiled = (id: number) => lookOf(id, registered) === 'unknown'
  const some = forms === null && found.some(({ id }) => veiled(id))
  return (
    <dialog
      ref={dialog}
      className="cmp-picker"
      aria-labelledby="titulo-elegir"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The dialog itself is only hit outside its content: on the backdrop
      onClick={(event) => event.target === event.currentTarget && onClose()}
      onKeyDown={walk}
    >
      <div className="cmp-picker-body">
        <header>
          {forms && (
            <button
              type="button"
              className="control"
              aria-label="Elegir otro"
              onClick={() => {
                setForms(null)
                setAsked(null)
              }}
            >
              <Icon name="left" />
            </button>
          )}
          <h2 ref={heading} id="titulo-elegir" tabIndex={-1}>
            {forms ? `¿Cuál ${forms.entry.name}?` : title}
          </h2>
          <button type="button" className="control" aria-label="Cerrar" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {!forms && (
          <form
            className="dex-search"
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              const [best] = searchDex(entries, text)
              if (fold(text) && best) setAsked(best)
            }}
          >
            <Icon name="search" />
            <input
              ref={field}
              type="search"
              aria-label="Buscar por nombre o número"
              placeholder="Nombre o número"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            {text && (
              <button
                type="button"
                aria-label="Borrar la búsqueda"
                onClick={() => {
                  setText('')
                  field.current?.focus()
                }}
              >
                <Icon name="close" />
              </button>
            )}
          </form>
        )}
        <p className="sr-only" role="status">
          {forms
            ? `${forms.entry.name} tiene ${forms.forms.length + 1} formas`
            : fold(wanted)
              ? found.length
                ? `${found.length} Pokémon`
                : 'Ningún resultado'
              : ''}
        </p>
        <div className="cmp-picker-scroll">
          {!forms && (some || registered.all) && (
            <p className="cmp-picker-note">
              Las siluetas son los que todavía no registraste.
              <button type="button" onClick={() => register.showAll(!registered.all)}>
                {registered.all ? 'Volver a las siluetas' : 'Ver todos a color'}
              </button>
            </p>
          )}
          <ul ref={results} role="list" data-forms={forms ? '' : undefined}>
            {forms
              ? [null, ...forms.forms].map((form) => {
                  const { id, slug, types } = form ?? forms.entry
                  return (
                    <Choice
                      key={slug}
                      id={id}
                      types={types}
                      name={form ? fullName(forms.entry, form) : forms.entry.name}
                      label={form ? '' : 'El de siempre'}
                      kind={kindOf(slug)}
                      veiled={veiled(forms.entry.id)}
                      chosen={slug === current}
                      onChoose={() => onChoose(slug)}
                    />
                  )
                })
              : found.map((entry) => {
                  const hidden = veiled(entry.id)
                  return (
                    <Choice
                      key={entry.id}
                      id={entry.id}
                      types={entry.types}
                      name={hidden && !named ? null : entry.name}
                      label={`N.º ${dexNumber(entry.id)}`}
                      kind={null}
                      veiled={hidden}
                      chosen={entry.slug === current}
                      busy={asked === entry}
                      onChoose={() => setAsked(entry)}
                    />
                  )
                })}
          </ul>
          {!forms && !found.length && (
            <p className="cmp-picker-none">
              Ninguno se llama así. Fijate cómo está escrito, o buscalo por su número.
            </p>
          )}
        </div>
      </div>
    </dialog>
  )
}

interface ChoiceProps {
  id: number
  types: DexEntry['types']
  /** Null while the visitor has not found out who it is */
  name: string | null
  label: string
  kind: string | null
  veiled: boolean
  chosen: boolean
  busy?: boolean
  onChoose: () => void
}

function Choice({ id, types, name, label, kind, veiled, chosen, busy, onChoose }: ChoiceProps) {
  const [failed, setFailed] = useState(0)
  const source = picturesOf(id)[failed]
  const light = {
    '--light': veiled ? 'var(--holo)' : TYPE_THEME[types[0]].light,
  } as CSSProperties
  return (
    <li style={light}>
      <button
        type="button"
        data-kind={kind ?? undefined}
        data-veiled={veiled || undefined}
        aria-pressed={chosen}
        aria-busy={busy || undefined}
        onClick={onChoose}
      >
        {source ? (
          <img
            key={source}
            crossOrigin="anonymous"
            src={source}
            alt=""
            width={512}
            height={512}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFailed(failed + 1)}
          />
        ) : (
          <span className="cmp-lost">Sin imagen</span>
        )}
        {label && <small>{label}</small>}
        {name ? <span>{name}</span> : <span className="sr-only">Sin registrar</span>}
      </button>
    </li>
  )
}
