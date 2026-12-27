import { useEffect, useRef } from 'react'

interface StripNavProps {
  label: string
  places: readonly string[]
  /** Position of the one on screen */
  current: number
  onGo: (place: number, byKeyboard: boolean) => void
}

export function StripNav({ label, places, current, onGo }: StripNavProps) {
  const list = useRef<HTMLDivElement>(null)

  // Keeps the current one in the middle when the strip is wider than the phone
  useEffect(() => {
    const strip = list.current!
    const button = strip.children[current] as HTMLElement | undefined
    if (!button) return
    strip.scrollTo({ left: button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2 })
  }, [current])

  return (
    <nav className="strip" aria-label={label}>
      <div ref={list} className="scrollbar-none">
        {places.map((name, index) => (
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
