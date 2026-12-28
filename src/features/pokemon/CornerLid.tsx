import { Link } from 'react-router-dom'
import { MusicButton } from '../music/MusicButton'
import { Icon } from '../../ui/Icon'

interface CornerLidProps {
  to: string
  state?: unknown
  title: string
  /** Where it goes, for whoever cannot see the arrow */
  label: string
}

/** The lid of the Pokedex folded into a corner of the stage: the way back. */
export function CornerLid({ to, state, title, label }: CornerLidProps) {
  return (
    <>
      <header className="lid">
        <Link viewTransition to={to} state={state} aria-label={label}>
          <Icon name="left" />
          <span className="device-lens" aria-hidden="true" />
          <span className="device-title">{title}</span>
        </Link>
      </header>
      <MusicButton className="round lid-music" />
    </>
  )
}
