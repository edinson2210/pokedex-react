import { useState } from 'react'

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'

// Seen in this visit: the browser has them, so they need neither waiting nor fading
const seen = new Set<number>()

interface PictureProps {
  id: number
  /** The list is moving too fast to be worth asking for it */
  wait: boolean
  subject: boolean
  /** Only its shape can be seen */
  veiled: boolean
  /** It is getting its colours for the first time */
  filling: boolean
}

/**
 * Large render of a Pokemon, or its shape made of light, with the small sprite as a spare. A body
 * of light holds the place until it loads.
 */
export function Picture({ id, wait, subject, veiled, filling }: PictureProps) {
  const [asked, setAsked] = useState(!wait || seen.has(id))
  const [source, setSource] = useState<'render' | 'sprite' | 'none'>('render')
  const [shown, setShown] = useState(seen.has(id))
  if (!asked && !wait) setAsked(true)

  const url = source === 'sprite' ? `${SPRITES}/${id}.png` : `${SPRITES}/other/home/${id}.png`
  // The one that is seen takes part in the page transition
  const flies = subject ? { viewTransitionName: 'dex-subject' } : undefined

  return (
    <>
      {!shown && <span className="dex-ghost" />}
      {source === 'none' && <span className="dex-lost">Sin imagen</span>}
      {shown && (veiled || filling) && (
        <span className="dex-shape" style={{ maskImage: `url("${url}")`, ...(veiled && flies) }} />
      )}
      {asked && source !== 'none' && (
        <span className="dex-window" data-filling={filling || undefined}>
          <img
            crossOrigin="anonymous"
            className="dex-image"
            src={url}
            alt=""
            width={512}
            height={512}
            decoding="async"
            draggable={false}
            data-shown={shown || undefined}
            style={veiled ? undefined : flies}
            onLoad={() => {
              if (source === 'render') seen.add(id)
              setShown(true)
            }}
            onError={() => {
              setShown(false)
              setSource(source === 'render' ? 'sprite' : 'none')
            }}
          />
        </span>
      )}
      {filling && <span className="dex-scan" />}
    </>
  )
}
