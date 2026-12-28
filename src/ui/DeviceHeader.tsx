import type { ReactNode } from 'react'
import { MusicButton } from '../features/music/MusicButton'
import './device.css'

interface DeviceHeaderProps {
  title: ReactNode
  /** Line under the title */
  note?: ReactNode
  /** Controls inside the lacquer */
  children?: ReactNode
  /** Dark strip attached under the lacquer */
  strip?: ReactNode
}

/**
 * The Pokedex: its top, with the lens, and the frame that goes on around the screen. The window
 * scrolls inside; the frame stays and lets the pointer through.
 */
export function DeviceHeader({ title, note, children, strip }: DeviceHeaderProps) {
  return (
    <>
      <header className="device">
        <div className="device-shell">
          <div className="device-brand">
            <span className="device-lens" aria-hidden="true" />
            <div>
              {title}
              {note && <p className="device-note">{note}</p>}
            </div>
            <span className="device-lamps" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </div>
          {children && (
            <div className="device-controls">
              {children}
              <MusicButton className="control device-music" />
            </div>
          )}
        </div>
        <span className="device-corners" aria-hidden="true" />
        {strip && <div className="device-strip">{strip}</div>}
      </header>
      <div className="device-frame" aria-hidden="true">
        <span className="device-hinge" />
        <span className="device-speaker" />
      </div>
    </>
  )
}
