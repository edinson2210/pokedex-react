import { useEffect, useRef, useState } from 'react'
import type { ComponentType } from 'react'
import type { Subject } from '../../three/types'
import { Icon } from '../../ui/Icon'
import type { ArSheetProps } from './ArSheet'
import { isDoorHere } from './way'
import './door.css'

interface ArDoorProps {
  /** With its model */
  subject: Subject
  name: string
  /** Its number, for its cry: a form may have none of its own */
  species: number
}

/** The way to see it in a house, on phones and tablets. Everything behind it comes when pressed. */
export function ArDoor(props: ArDoorProps) {
  const [here] = useState(isDoorHere)
  const [Sheet, setSheet] = useState<ComponentType<ArSheetProps> | null>(null)
  const [state, setState] = useState<'closed' | 'coming' | 'open' | 'failed'>('closed')
  const button = useRef<HTMLButtonElement>(null)
  const there = useRef(true)
  useEffect(() => {
    there.current = true
    return () => void (there.current = false)
  }, [])
  if (!here) return null

  const open = async () => {
    if (state === 'coming') return
    setState('coming')
    try {
      const { ArSheet } = await import('./ArSheet')
      if (!there.current) return
      setSheet(() => ArSheet)
      setState('open')
    } catch {
      if (there.current) setState('failed')
    }
  }
  return (
    <>
      <button
        ref={button}
        type="button"
        className="home-door"
        aria-haspopup="dialog"
        aria-label="Ver en tu casa"
        aria-busy={state === 'coming'}
        onClick={() => void open()}
      >
        <Icon name="home" />
        <span>
          <i>Ver </i>en tu casa
        </span>
      </button>
      <span className="home-failed" role="status">
        {state === 'failed' && 'No pudimos abrirlo. Revisá tu conexión o recargá la página.'}
      </span>
      {state === 'open' && Sheet && (
        <Sheet
          {...props}
          onClose={() => {
            setState('closed')
            button.current?.focus({ preventScroll: true })
          }}
        />
      )}
    </>
  )
}
