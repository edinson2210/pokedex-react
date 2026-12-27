import { useEffect, useRef, useState } from 'react'
import './lid.css'

/** How much faster it goes once somebody wants to get on */
const HURRY = 6

/**
 * The front cover of the Pokedex, which opens on its hinge over a page that is already working.
 * Any press, key or scroll hurries it out of the way.
 */
export function Lid() {
  const [closed, setClosed] = useState(true)
  const lid = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!closed) return
    const hurry = () => {
      const running = lid.current?.getAnimations({ subtree: true }) ?? []
      for (const animation of running) animation.updatePlaybackRate(HURRY)
    }
    const moves = ['pointerdown', 'keydown', 'wheel', 'touchmove', 'scroll'] as const
    for (const move of moves) window.addEventListener(move, hurry, { passive: true })
    return () => {
      for (const move of moves) window.removeEventListener(move, hurry)
    }
  }, [closed])

  if (!closed) return null
  return (
    <div
      ref={lid}
      className="lid-scene"
      aria-hidden="true"
      onAnimationEnd={({ animationName }) => animationName === 'lid-open' && setClosed(false)}
    >
      <span className="lid-dark" />
      <span className="lid-lens" />
      <div className="lid-door">
        <span className="lid-plate" />
        <span className="lid-ball" />
        <span className="lid-shade" />
      </div>
    </div>
  )
}
