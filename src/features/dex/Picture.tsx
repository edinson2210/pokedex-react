import { useState } from 'react'

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'

// Seen in this visit: the browser has them, so they need neither waiting nor fading
const seen = new Set<number>()

interface PictureProps {
  id: number
  /** The list is moving too fast to be worth asking for it */
  wait: boolean
  subject: boolean
}

/** Large render of a Pokemon over a hologram silhouette, with the small sprite as a spare. */
export function Picture({ id, wait, subject }: PictureProps) {
  const [asked, setAsked] = useState(!wait || seen.has(id))
  const [source, setSource] = useState<'render' | 'sprite' | 'none'>('render')
  const [shown, setShown] = useState(seen.has(id))
  if (!asked && !wait) setAsked(true)

  return (
    <>
      {!shown && <span className="dex-ghost" />}
      {source === 'none' && <span className="dex-lost">Sin imagen</span>}
      {asked && source !== 'none' && (
        <img
          crossOrigin="anonymous"
          className="dex-image"
          src={source === 'sprite' ? `${SPRITES}/${id}.png` : `${SPRITES}/other/home/${id}.png`}
          alt=""
          width={512}
          height={512}
          decoding="async"
          draggable={false}
          data-shown={shown || undefined}
          style={subject ? { viewTransitionName: 'dex-subject' } : undefined}
          onLoad={() => {
            if (source === 'render') seen.add(id)
            setShown(true)
          }}
          onError={() => {
            setShown(false)
            setSource(source === 'render' ? 'sprite' : 'none')
          }}
        />
      )}
    </>
  )
}
