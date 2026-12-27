import { useState } from 'react'
import type { DexDetail } from '../../../data/types'
import { Section } from '../Section'

export function Texts({ texts }: { texts: DexDetail['texts'] }) {
  const [version, setVersion] = useState<string | null>(null)
  if (!texts.length) return null
  const shown = texts.find((one) => one.version === version) ?? texts[texts.length - 1]
  return (
    <Section id="textos" title="Lo que dice la Pokédex">
      <figure className="entry" aria-live="polite">
        <blockquote key={shown.version}>{shown.text}</blockquote>
        <figcaption>Pokémon {shown.version}</figcaption>
      </figure>
      {texts.length > 1 && (
        <div className="versions" role="group" aria-label="Elegir la edición">
          {[...texts].reverse().map((one) => (
            <button
              key={one.version}
              type="button"
              className="control"
              aria-pressed={one === shown}
              onClick={() => setVersion(one.version)}
            >
              {one.version}
            </button>
          ))}
        </div>
      )}
    </Section>
  )
}
