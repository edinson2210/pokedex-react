import { Icon } from '../../ui/Icon'
import { musicOn, useMusicOn } from './music'

/** Turns the music on and off, everywhere at once */
export function MusicButton({ className }: { className: string }) {
  const on = useMusicOn()
  return (
    <button
      type="button"
      className={`music-button ${className}`}
      aria-pressed={on}
      aria-label="Música"
      title={on ? 'Apagar la música' : 'Poner música'}
      onClick={() => musicOn.set(!on)}
    >
      <Icon name={on ? 'music' : 'quiet'} />
    </button>
  )
}
