import { Icon } from '../../ui/Icon'
import type { Saved } from './teams'

export interface Undo {
  text: string
  back: () => void
}

/** What has just been done, with its way back. It stays until something else is done. */
export function UndoBar({ undo, onDone }: { undo: Undo | null; onDone: () => void }) {
  return (
    <div className="team-undo" role="status" data-on={undo ? '' : undefined}>
      {undo && (
        <>
          <span>{undo.text}</span>
          <button
            type="button"
            onClick={() => {
              undo.back()
              onDone()
            }}
          >
            Deshacer
          </button>
          <button type="button" aria-label="Cerrar el aviso" onClick={onDone}>
            <Icon name="close" />
          </button>
        </>
      )}
    </div>
  )
}

const TROUBLE = {
  unsaved:
    'No pudimos guardar: el lugar de este aparato está lleno o bloqueado. Lo que armes dura hasta que cierres la página.',
  newer:
    'Una versión más nueva de la Pokédex guardó tus equipos. Siguen ahí: volvé a cargar la página. Lo que armes ahora no se guarda.',
  lost: 'Había equipos guardados que no pudimos leer. No los borramos: quedaron aparte.',
}

export function Trouble({ trouble, damaged }: Pick<Saved, 'trouble' | 'damaged'>) {
  const words = [
    trouble && TROUBLE[trouble],
    damaged === 1 && 'Un equipo guardado está dañado y no se puede mostrar. No lo borramos.',
    damaged > 1 &&
      `${damaged} equipos guardados están dañados y no se pueden mostrar. No los borramos.`,
  ].filter(Boolean)
  if (!words.length) return null
  return (
    <p className="team-trouble" role="alert">
      {words.join(' ')}
    </p>
  )
}
