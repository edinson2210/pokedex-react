import { useEffect, useRef } from 'react'
import { REGIONS } from '../../lib/regions'

interface RegionNavProps {
  /** Position of the region on screen */
  current: number
  onGo: (region: number, byKeyboard: boolean) => void
}

export function RegionNav({ current, onGo }: RegionNavProps) {
  const list = useRef<HTMLDivElement>(null)

  // Keeps the region on screen in the middle of the strip when the strip is wider than the phone
  useEffect(() => {
    const strip = list.current!
    const button = strip.children[current] as HTMLElement
    strip.scrollTo({ left: button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2 })
  }, [current])

  return (
    <nav className="dex-regions" aria-label="Ir a una región">
      <div ref={list} className="scrollbar-none">
        {REGIONS.map((name, index) => (
          <button
            key={name}
            type="button"
            aria-current={index === current ? 'true' : undefined}
            onClick={(event) => onGo(index, event.detail === 0)}
          >
            {name}
          </button>
        ))}
      </div>
    </nav>
  )
}
