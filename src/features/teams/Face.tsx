import { useState } from 'react'
import { picturesOf } from '../pokemon/pictures'

/** The picture of one of them, small. Nothing when there is none. */
export function Face({ id }: { id: number }) {
  const [failed, setFailed] = useState(0)
  const source = picturesOf(id)[failed]
  if (!source) return <span className="team-lost">Sin imagen</span>
  return (
    <img
      key={source}
      crossOrigin="anonymous"
      src={source}
      alt=""
      width={512}
      height={512}
      decoding="async"
      draggable={false}
      onError={() => setFailed(failed + 1)}
    />
  )
}
