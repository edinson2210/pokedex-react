import { useLayoutEffect, useRef } from 'react'
import { REGIONS } from '../../lib/regions'
import { Icon } from '../../ui/Icon'
import { ALL } from './game'

interface RegionSheetProps {
  region: number
  /** There is a game that would be left half way */
  playing: boolean
  onChoose: (region: number) => void
  onClose: () => void
}

const CHOICES = [
  { region: ALL, name: 'Todas las regiones' },
  ...REGIONS.map((name, index) => ({ region: index + 1, name })),
]

/** Where the Pokemon of the game come from. Mounted means open. */
export function RegionSheet({ region, playing, onChoose, onClose }: RegionSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const sheet = dialog.current!
    sheet.showModal()
    return () => sheet.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="quiz-sheet"
      aria-labelledby="titulo-region"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The dialog itself is only hit outside its content: on the backdrop
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div>
        <header>
          <h2 id="titulo-region">¿De dónde salen?</h2>
          <button type="button" className="control" aria-label="Cerrar" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {playing && <p>Si cambiás, empieza una partida nueva.</p>}
        <div className="quiz-regions">
          {CHOICES.map((choice) => (
            <button
              key={choice.region}
              type="button"
              className="control"
              aria-pressed={choice.region === region}
              onClick={() => (choice.region === region ? onClose() : onChoose(choice.region))}
            >
              {choice.name}
            </button>
          ))}
        </div>
      </div>
    </dialog>
  )
}
