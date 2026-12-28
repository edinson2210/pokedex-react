// What the voice of the Pokedex says, by the id of the species or of the form.
import { readdirSync, readFileSync } from 'node:fs'

const DATA = new URL('../../public/data/', import.meta.url)
const read = (path) => JSON.parse(readFileSync(new URL(path, DATA), 'utf8'))

/** As `introduction` of the page: what is heard is what is read. A test keeps them together. */
export function introduction(texts) {
  const short = texts.filter(({ text }) => text.length <= 150)
  if (short.length) return short.at(-1).text
  return [...texts].sort((a, b) => a.text.length - b.text.length)[0]?.text ?? ''
}

/** Signs and lone letters, as they are said */
export const aloud = (name) =>
  name
    .replace('♀', ' hembra')
    .replace('♂', ' macho')
    .replace('Mr.', 'Míster')
    .replace('Jr.', 'Júnior')
    .replace('Porygon2', 'Porygon dos')
    .replace(/[ -]X\b/, ' equis')
    .replace(/[ -]Y\b/, ' i griega')
    .replace(/[ -]Z\b/, ' zeta')
    .replace(/ \((.*)\)/, ', $1')

/** Numbers with their units in words: a voice can read "km/h" letter by letter */
export const measured = (text) =>
  text
    .replace(/(\d) (?=\d{3}\b)/g, '$1')
    .replace(/(?<!\d)1 km\b(?!\/)/g, 'un kilómetro')
    .replace(/[−-](?=\d)/g, 'menos ')
    .replace(/(\d) ?km\/h/g, '$1 kilómetros por hora')
    .replace(/(\d) ?km\b/g, '$1 kilómetros')
    .replace(/(\d) ?kg\b/g, '$1 kilos')
    .replace(/(\d) ?cm\b/g, '$1 centímetros')
    .replace(/(\d) ?m\b/g, '$1 metros')
    .replace(/(\d) ?[º°] ?C\b/g, '$1 grados')
    .replace(/(\d) V\b/g, '$1 voltios')
    .replace(/(\d) Hz\b/g, '$1 hercios')
    .replace(/(\d) ?%/g, '$1 por ciento')

export const fullName = (name, form) => (form.includes(name) ? form : `${name}, ${form}`)

/** The species say who they are and their text. The forms, only their name: the text is not theirs. */
export function readLines() {
  const names = new Map(read('index.json').map(({ id, name }) => [id, name]))
  const lines = []
  for (const file of readdirSync(new URL('p/', DATA))) {
    const id = Number.parseInt(file)
    const { genus, texts, forms } = read(`p/${file}`)
    const name = names.get(id)
    lines.push({ id, text: `${aloud(name)}. ${genus}. ${measured(introduction(texts))}` })
    for (const form of forms) {
      lines.push({ id: form.id, text: `${measured(aloud(fullName(name, form.name)))}.` })
    }
  }
  return lines.sort((a, b) => a.id - b.id)
}
