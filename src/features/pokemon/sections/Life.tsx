import type { CSSProperties } from 'react'
import type { DexDetail } from '../../../data/types'
import { Section } from '../Section'
import { captureWords, effortWords, experienceFor, number, sexWords } from '../words'

const list = new Intl.ListFormat('es', { type: 'conjunction' })

export function Life({ detail }: { detail: DexDetail }) {
  const { female, eggGroups, hatch, growth, happiness, habitat, items } = detail
  const capture = captureWords(detail.captureRate)
  const effort = effortWords(detail.effort)
  const breeds = !eggGroups.includes('Desconocido')
  return (
    <Section id="crianza" title="Crianza y captura">
      <div className="life">
        <div className="life-main">
          <h3>{capture.title}</h3>
          <p>
            Con todos sus PS y una Poké Ball común, sale bien alrededor de 1 de cada {capture.tries}{' '}
            tiros. Su ratio de captura es {detail.captureRate}, de 255 posibles.
          </p>
        </div>
        <div className="life-main">
          <h3>{sexWords(female)}</h3>
          {female !== null && (
            <>
              <span
                className="sexes"
                aria-hidden="true"
                style={{ '--female': `${female}%` } as CSSProperties}
              />
              <p>
                {female > 0 && <span className="sex-female">{number(female)} % hembras</span>}
                {female < 100 && <span className="sex-male">{number(100 - female)} % machos</span>}
              </p>
            </>
          )}
        </div>
      </div>
      <dl className="facts">
        <div>
          <dt>Grupos huevo</dt>
          <dd>{breeds ? list.format(eggGroups) : 'Ninguno: no se puede criar'}</dd>
        </div>
        <div>
          <dt>Para que salga del huevo</dt>
          <dd>{number(hatch)} pasos</dd>
        </div>
        <div>
          <dt>Crecimiento</dt>
          <dd>
            {growth}
            {experienceFor(growth) && (
              <span>{number(experienceFor(growth))} de experiencia para el nivel 100</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Amistad al atraparlo</dt>
          <dd>{happiness} de 255</dd>
        </div>
        {effort && (
          <div>
            <dt>Puntos de esfuerzo al vencerlo</dt>
            <dd>{effort}</dd>
          </div>
        )}
        <div>
          <dt>Experiencia que da</dt>
          <dd>{detail.baseExperience} de base</dd>
        </div>
        {habitat && (
          <div>
            <dt>Hábitat</dt>
            <dd>{habitat}</dd>
          </div>
        )}
        {items.length > 0 && (
          <div>
            <dt>Puede llevar encima</dt>
            <dd>
              {items.map((item) => (
                <span key={item.name} className="fact-line">
                  {item.name}, {number(item.rarity)} %
                </span>
              ))}
            </dd>
          </div>
        )}
      </dl>
    </Section>
  )
}
