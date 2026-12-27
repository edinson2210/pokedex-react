import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { patiently } from '../../data/patience'
import type { Ar, ArState } from '../../three/ar/arSession'
import type { ArFile } from '../../three/ar/arFile'
import { isHuge, realScale, startScale } from '../../three/ar/arSize'
import type { Subject } from '../../three/types'
import { Icon } from '../../ui/Icon'
import { canPlayCries } from '../pokemon/cries'
import { picturesOf } from '../pokemon/pictures'
import { stageHost } from '../pokemon/stageHost'
import { voice } from '../quiz/voice'
import { findWay } from './way'
import type { Way } from './way'
import { ENDED, failureOf, guide, long, LOST, MISSING, sizeWords } from './words'
import './ar.css'

export interface ArSheetProps {
  subject: Subject
  name: string
  species: number
  onClose: () => void
}

/** Mounted is open. The stage waits behind, just as it was. */
export function ArSheet(props: ArSheetProps) {
  const [way, setWay] = useState<Way | null>(null)
  useEffect(() => {
    let gone = false
    void findWay().then((found) => {
      if (!gone) setWay(found)
    })
    return () => {
      gone = true
    }
  }, [])
  useEffect(() => {
    stageHost.hold(true)
    return () => stageHost.hold(false)
  }, [])

  if (way?.way === 'webxr') return <Camera {...props} />
  if (way?.way === 'quick-look') return <Viewer {...props} />
  const missing = way?.way === 'none' ? MISSING[way.why] : null
  return (
    <Sheet title={missing?.title ?? 'Ver en tu casa'} onClose={props.onClose}>
      {missing ? <p>{missing.text}</p> : <Preparing {...props} />}
      {missing && (
        <button type="button" className="control main ar-go" onClick={props.onClose}>
          Entendido
        </button>
      )}
    </Sheet>
  )
}

interface SheetProps {
  title: string
  /** The camera is on: it leaves the screen, but not the page */
  away?: boolean
  onClose: () => void
  children: ReactNode
}

function Sheet({ title, away = false, onClose, children }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const sheet = dialog.current!
    if (away) return
    sheet.showModal()
    return () => sheet.close()
  }, [away])
  // Out of the page, whose first screen does not let the pointer in
  return createPortal(
    <dialog
      ref={dialog}
      className="ar-sheet"
      aria-labelledby="titulo-ar"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The dialog itself is only hit outside its content: on the backdrop
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div>
        <header>
          <h2 id="titulo-ar">{title}</h2>
          <button type="button" className="control" aria-label="Cerrar" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}

function Preparing({ subject, name }: Pick<ArSheetProps, 'subject' | 'name'>) {
  return (
    <div className="ar-preparing">
      <Face subject={subject} />
      <p role="status">Preparando a {name}…</p>
    </div>
  )
}

function Face({ subject }: { subject: Subject }) {
  const [failed, setFailed] = useState(0)
  const source = [subject.picture, picturesOf(subject.id)[1]][failed]
  // Without a picture there is still an image, or the iPhone would not open its viewer
  return (
    <img
      src={source ?? '/favicon.svg'}
      crossOrigin="anonymous"
      alt=""
      width={128}
      height={128}
      draggable={false}
      onError={() => setFailed((n) => Math.min(2, n + 1))}
    />
  )
}

function Lost({ onRetry }: { onRetry: () => void }) {
  return (
    <>
      <p role="alert">{LOST}</p>
      <button type="button" className="control main ar-go" onClick={onRetry}>
        Reintentar
      </button>
    </>
  )
}

/** Android: the camera of the phone, inside this same page */
function Camera(props: ArSheetProps) {
  const { subject, name, species, onClose } = props
  const [step, setStep] = useState<'preparing' | 'ready' | 'opening' | 'running' | 'lost'>(
    'preparing',
  )
  const [attempt, setAttempt] = useState(0)
  const [note, setNote] = useState('')
  const [huge, setHuge] = useState(false)
  const [state, setState] = useState<ArState | null>(null)
  const ar = useRef<Ar | null>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  const again = useCallback(() => {
    setStep('preparing')
    setState(null)
    setAttempt((n) => n + 1)
  }, [])

  useEffect(() => {
    let gone = false
    let mine: Ar | null = null
    const sounds = canPlayCries()
    if (sounds) voice.preload(subject.id)
    const cry = async () => {
      if (!sounds) return
      // Some forms have no cry of their own: the games use the one of the species
      for (const id of new Set([subject.id, species])) {
        try {
          return await voice.play(id)
        } catch {
          if (gone) return
        }
      }
    }
    const prepare = async () => {
      try {
        const { prepareAr } = await patiently(() => import('../../three/ar/arSession'))
        if (gone) return
        mine = await prepareAr(subject, {
          onState: setState,
          onArrive: () => void cry(),
          onEnd(asked) {
            if (gone) return
            if (asked) return close.current()
            setNote(ENDED)
            again()
          },
          say: (now) => [
            now.phase === 'there' ? sizeWords(subject.height, now.ratio, now.huge) : '',
            guide({ ...now, name }),
            'Para salir, usá el botón Atrás del teléfono',
          ],
        })
        if (gone) return mine.dispose()
        ar.current = mine
        setHuge(mine.huge)
        setStep('ready')
      } catch (error) {
        console.warn('Augmented reality could not be prepared', error)
        if (!gone) setStep('lost')
      }
    }
    void prepare()
    return () => {
      gone = true
      ar.current = null
      mine?.dispose()
      voice.hush()
    }
  }, [attempt, again, subject, species, name])

  // A press on a button is not a touch on the floor
  useEffect(() => {
    const root = overlay.current!
    const guard = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('button')) event.preventDefault()
    }
    root.addEventListener('beforexrselect', guard)
    return () => root.removeEventListener('beforexrselect', guard)
  }, [])

  const start = async () => {
    const mine = ar.current
    if (!mine || step !== 'ready') return
    if (canPlayCries()) voice.wake()
    setNote('')
    setStep('opening')
    try {
      await mine.start(overlay.current!)
      if (ar.current === mine) setStep('running')
    } catch (error) {
      if (ar.current !== mine) return
      console.warn('The camera did not open', error)
      setNote(failureOf(error))
      // Whoever said no may say yes right after. Anything else starts from nothing.
      if (error instanceof DOMException && error.name === 'NotAllowedError') setStep('ready')
      else again()
    }
  }

  const words = state && sizeWords(subject.height, state.ratio, state.huge)
  const there = state?.phase === 'there' || state?.phase === 'arriving'
  const real = state !== null && Math.abs(state.ratio - 1) < 0.01
  const help = state ? guide({ ...state, name }) : ''
  return (
    <>
      <Sheet title="Ver en tu casa" away={step === 'running'} onClose={onClose}>
        {note && (
          <p className="ar-note" role="alert">
            {note}
          </p>
        )}
        {step === 'lost' ? (
          <Lost onRetry={again} />
        ) : step === 'preparing' ? (
          <Preparing subject={subject} name={name} />
        ) : (
          <>
            <div className="ar-ready">
              <Face subject={subject} />
              <p>
                {name} mide <b>{long(subject.height)}</b>.{' '}
                {huge
                  ? 'Empieza en miniatura para que entre, y ahí lo pasás a su tamaño real.'
                  : 'Vas a verlo en tu piso, a tamaño real.'}
              </p>
            </div>
            <button
              type="button"
              className="control main ar-go"
              disabled={step === 'opening'}
              onClick={() => void start()}
            >
              Abrir la cámara
            </button>
            <p className="ar-small">
              El teléfono te va a pedir permiso. Lo que ve la cámara no se guarda ni se manda.
            </p>
          </>
        )}
      </Sheet>
      {createPortal(
        <div ref={overlay} className="ar-overlay" data-on={step === 'running' || undefined}>
          <div className="ar-top">
            <p className="ar-size" role="status">
              {there ? words : name}
            </p>
            <button type="button" className="ar-leave" onClick={() => ar.current?.leave()}>
              <Icon name="close" />
              Salir
            </button>
          </div>
          <div className="ar-bottom">
            {help && (
              <p key={help} className="ar-guide" role="status" data-fades={there || undefined}>
                {help}
              </p>
            )}
            {there && state.huge && (
              <div className="ar-sizes" role="group" aria-label="Tamaño">
                <button
                  type="button"
                  aria-pressed={!real}
                  onClick={() => ar.current?.resize('miniature')}
                >
                  Miniatura
                </button>
                <button
                  type="button"
                  aria-pressed={real}
                  onClick={() => ar.current?.resize('real')}
                >
                  Tamaño real
                </button>
              </div>
            )}
            {there && !state.huge && !real && (
              <div className="ar-sizes">
                <button type="button" onClick={() => ar.current?.resize('real')}>
                  Volver al tamaño real
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}

/** iPhone: the viewer of the system, which only opens in a press on a link that is ready */
function Viewer(props: ArSheetProps) {
  const { subject, name, onClose } = props
  const [attempt, setAttempt] = useState(0)
  const [file, setFile] = useState<ArFile | null>(null)
  const [size, setSize] = useState<'real' | 'miniature' | null>(null)
  const [made, setMade] = useState<{ url: string; size: string } | null>(null)
  const [lost, setLost] = useState(false)

  useEffect(() => {
    let gone = false
    let mine: ArFile | null = null
    const prepare = async () => {
      try {
        const { prepareFile } = await patiently(() => import('../../three/ar/arFile'))
        if (gone) return
        mine = await prepareFile(subject)
        if (gone) return mine.dispose()
        setFile(mine)
        setSize(isHuge(mine.body) ? 'miniature' : 'real')
      } catch (error) {
        console.warn('Its file could not be prepared', error)
        if (!gone) setLost(true)
      }
    }
    void prepare()
    return () => {
      gone = true
      mine?.dispose()
    }
  }, [subject, attempt])

  // The link lives as long as this size is on screen: the viewer reads it when it is pressed
  useEffect(() => {
    if (!file || !size) return
    let gone = false
    let url = ''
    // After the words are painted: the conversion stops everything for a moment
    const timer = window.setTimeout(() => {
      const scale = size === 'real' ? realScale(file.body) : startScale(file.body)
      file.make(scale).then(
        (blob) => {
          if (gone) return
          url = URL.createObjectURL(blob)
          setMade({ url, size })
        },
        (error: unknown) => {
          console.warn('Its file could not be made', error)
          if (!gone) setLost(true)
        },
      )
    }, 60)
    return () => {
      gone = true
      window.clearTimeout(timer)
      if (url) URL.revokeObjectURL(url)
    }
  }, [file, size])

  const retry = () => {
    setLost(false)
    setFile(null)
    setMade(null)
    setAttempt((n) => n + 1)
  }
  const huge = file !== null && isHuge(file.body)
  const real = size === 'real'
  const ratio = file && !real ? startScale(file.body) / realScale(file.body) : 1
  const ready = made !== null && made.size === size
  return (
    <Sheet title="Ver en tu casa" onClose={onClose}>
      {lost ? (
        <Lost onRetry={retry} />
      ) : (
        <>
          {huge && (
            <div className="ar-sizes" role="group" aria-label="Tamaño">
              <button type="button" aria-pressed={!real} onClick={() => setSize('miniature')}>
                Miniatura
              </button>
              <button type="button" aria-pressed={real} onClick={() => setSize('real')}>
                Tamaño real
              </button>
            </div>
          )}
          {!ready ? (
            <Preparing subject={subject} name={name} />
          ) : (
            <>
              <p>
                Va a medir <b>{sizeWords(subject.height, ratio, huge)}</b>.{' '}
                {huge && real && 'Buscá un patio o una plaza: adentro no entra.'}
              </p>
              {/* Safari opens its viewer only if the picture is the first thing in the link */}
              <a
                rel="ar"
                className="ar-link"
                // Its real size is a promise, so two fingers cannot change it
                href={`${made.url}#allowsContentScaling=${real ? 0 : 1}`}
                download={`${name}.usdz`}
              >
                <Face subject={subject} />
                <span className="control main ar-go">Ponerlo en tu casa</span>
              </a>
              <p className="ar-small">
                Mové el iPhone despacio apuntando al piso. Lo que ve la cámara no se guarda ni se
                manda.
              </p>
            </>
          )}
        </>
      )}
    </Sheet>
  )
}
