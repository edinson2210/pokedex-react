// What augmented reality says, for children and for whoever lends them the phone.
import type { VisitPhase } from '../../three/ar/visit'
import { metres } from '../pokemon/words'
import type { Missing } from './way'

/** Whoever is not a metre long is said in centimetres */
export function long(value: number): string {
  const cm = Math.round(value * 100)
  return cm < 100 ? `${Math.max(1, cm)} cm` : metres(value)
}

/** `ratio`: of its real size. The metres that are said are those of the floor. */
export function sizeWords(real: number, ratio: number, huge: boolean): string {
  const size = long(real * ratio)
  if (Math.abs(ratio - 1) < 0.01) return `${size}, tamaño real`
  if (huge) return `${size}, miniatura`
  return `${size}, más ${ratio > 1 ? 'grande' : 'chico'} que el real`
}

interface Moment {
  phase: VisitPhase
  slow: boolean
  name: string
}

export function guide({ phase, slow, name }: Moment): string {
  switch (phase) {
    case 'searching':
      return slow
        ? 'Todavía no encuentro el piso. Probá con más luz, o donde el piso tenga dibujos'
        : 'Mové el teléfono despacio apuntando al piso'
    case 'aiming':
      return `Tocá la pantalla y aparece ${name}`
    case 'arriving':
      return ''
    case 'there':
      return 'Un dedo para girarlo, dos para cambiar su tamaño. Tocá el piso y va para ahí'
  }
}

export const MISSING: Record<Missing, { title: string; text: string }> = {
  app: {
    title: 'Abrilo en tu navegador',
    text: 'Estás viendo la Pokédex adentro de otra aplicación, y ahí no se puede usar la cámara. Abrí esta página en Chrome, o en Safari si es un iPhone.',
  },
  insecure: {
    title: 'Falta una dirección segura',
    text: 'La cámara solo se puede usar si la dirección de la página empieza con https.',
  },
  chrome: {
    title: 'Abrilo en Chrome',
    text: 'Este navegador no sabe poner cosas en tu casa con la cámara. Abrí esta página en Chrome y tocá el botón otra vez.',
  },
  safari: {
    title: 'Abrilo en Safari',
    text: 'Este navegador no abre el visor de realidad aumentada del iPhone. Abrí esta página en Safari y tocá el botón otra vez.',
  },
  services: {
    title: 'A este teléfono le falta algo',
    text: 'Necesita los “Servicios de Google Play para RA”, que son gratis y están en Play Store. Si la tienda dice que no son compatibles, este teléfono no puede.',
  },
}

/** Why the camera did not open */
export function failureOf(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') {
    return 'Sin permiso para usar la cámara no podemos verlo en tu casa. Si querés, tocá otra vez y elegí “Permitir”. Si no te lo pregunta, se cambia en los permisos de esta página.'
  }
  if (name === 'NotSupportedError') {
    return 'Este teléfono no pudo empezar. Fijate en Play Store que los “Servicios de Google Play para RA” estén instalados y al día.'
  }
  return 'No se pudo abrir la cámara. Cerrá otras aplicaciones que la estén usando y probá otra vez.'
}

export const ENDED = 'La cámara se cerró. Cuando quieras, la abrís otra vez.'
export const LOST =
  'No pudimos traer lo que hace falta. Revisá tu conexión y probá otra vez. Si sigue igual, recargá la página.'
