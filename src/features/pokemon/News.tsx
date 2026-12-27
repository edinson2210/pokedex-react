import { useState } from 'react'

/** What the Pokedex has just learned, said once and without getting in the way. */
export function News({ text }: { text: string }) {
  // The words stay while it fades
  const [said, setSaid] = useState(text)
  if (text && text !== said) setSaid(text)
  return (
    <>
      <p className="news" aria-hidden="true" data-on={text ? '' : undefined}>
        <span className="device-lens" />
        {said}
      </p>
      <p className="sr-only" role="status">
        {text}
      </p>
    </>
  )
}
