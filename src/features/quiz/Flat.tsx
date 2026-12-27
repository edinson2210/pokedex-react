import { useState } from 'react'
import { picturesOf } from '../pokemon/pictures'

/** The secret without 3D: the shape of its picture, which fills with its colours once told. */
export function Flat({ id, told }: { id: number; told: boolean }) {
  const [failed, setFailed] = useState(0)
  const source = picturesOf(id)[failed]
  return (
    <div className="quiz-flat" data-told={told || undefined} aria-hidden="true">
      <span className="stand-disc" />
      {!source && <span className="quiz-lost">No llegó la silueta</span>}
      {source && (
        <>
          {/* Only its pixels are secret: it is loaded, and stays out of sight until it is told */}
          <img
            key={source}
            crossOrigin="anonymous"
            src={source}
            alt=""
            width={512}
            height={512}
            draggable={false}
            onError={() => setFailed(failed + 1)}
          />
          <span className="quiz-shape" style={{ maskImage: `url("${source}")` }} />
          <span className="quiz-line" />
        </>
      )}
    </div>
  )
}
