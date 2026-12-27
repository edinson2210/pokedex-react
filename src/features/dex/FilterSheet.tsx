import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Icon } from '../../ui/Icon'

interface FilterSheetProps {
  children: ReactNode
  /** What the main button says, such as "Ver 34 Pokémon" */
  action: string
  onClear: (() => void) | null
  onClose: () => void
}

/** Bottom sheet for phones. Mounted means open; the native dialog keeps focus and Escape. */
export function FilterSheet({ children, action, onClear, onClose }: FilterSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null)

  // Closing it while it is still in the page gives the focus back to the button that opened it
  useLayoutEffect(() => {
    const sheet = dialog.current!
    sheet.showModal()
    return () => sheet.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="dex-sheet"
      aria-labelledby="titulo-filtros"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The dialog itself is only hit outside its content: on the backdrop
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="dex-sheet-body">
        <div className="dex-sheet-head">
          <h2 id="titulo-filtros">Filtrar y ordenar</h2>
          <button type="button" className="control" aria-label="Cerrar" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        <div className="dex-sheet-scroll">{children}</div>
        <div className="dex-sheet-foot">
          <button type="button" className="control" disabled={!onClear} onClick={() => onClear?.()}>
            Limpiar
          </button>
          <button type="button" className="control main" onClick={onClose}>
            {action}
          </button>
        </div>
      </div>
    </dialog>
  )
}
