// The letters of the page of a Pokemon, asked for from the start: a change of them would move it all.
import { useEffect, useState } from 'react'

const FACES = ['800 62px', '500 17px', '700 16px'].map((face) => `${face} "Bricolage Grotesque"`)

let ready = typeof document === 'undefined' || !document.fonts
/** Without connection the browser uses its own ones: that is an answer too */
const coming = ready
  ? Promise.resolve()
  : Promise.allSettled(FACES.map((face) => document.fonts.load(face))).then(() => {
      ready = true
    })

export function useLetters(): boolean {
  const [known, setKnown] = useState(ready)
  useEffect(() => {
    if (!known) void coming.then(() => setKnown(true))
  }, [known])
  return known
}
