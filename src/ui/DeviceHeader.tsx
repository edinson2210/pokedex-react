import type { ReactNode } from 'react'
import './device.css'

interface DeviceHeaderProps {
  title: ReactNode
  /** Controls inside the lacquer */
  children?: ReactNode
  /** Dark strip attached under the lacquer */
  strip?: ReactNode
}

/** Top of the Pokedex: red lacquer, blue lens and three lamps. */
export function DeviceHeader({ title, children, strip }: DeviceHeaderProps) {
  return (
    <header className="device">
      <div className="device-shell">
        <div className="device-brand">
          <span className="device-lens" aria-hidden="true" />
          {title}
          <span className="device-lamps" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
        {children && <div className="device-controls">{children}</div>}
      </div>
      {strip && <div className="device-strip">{strip}</div>}
    </header>
  )
}
