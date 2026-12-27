// Turns the reviewed decisions into the entries of the book and, when they ask for it, our copies.
import { statSync } from 'node:fs'
import {
  bend,
  clean,
  colourParts,
  contrastParts,
  curl,
  cut,
  dropColours,
  dropPieces,
  fadeParts,
  smooth,
  findClip,
  freeze,
  glowParts,
  keepClip,
  liftParts,
  makeOpaque,
  outlineParts,
  removeParts,
  resizeIris,
} from './edit.mjs'
import { clipIris, paint, swapColours } from './eyes.mjs'
import { compress, readGlb, writeGlb } from './glb.mjs'
import {
  fitBones,
  lowerArms,
  lowerLimbs,
  moveNamed,
  restBones,
  tieChains,
  turnNamed,
  turnWhole,
} from './pose.mjs'
import { isForm } from './forms.mjs'
import { CDN, SPECIES } from './source.mjs'

/** Bigger files are too slow for a phone, so they get a copy of our own */
export const HEAVY = 1_000_000
export const LIMIT = 1_500_000

const EDITS =
  'remove clean pieces cut opaque uncolour move freeze loop arms bones whole as copy iris paint lift colour contrast bend curl swap limbs outline fade glow smooth fit rest chains'.split(
    ' ',
  )

/** Whether a file can be used as it comes from the collection */
export const needsCopy = (decision, bytes) =>
  bytes > HEAVY || EDITS.some((edit) => decision[edit] !== undefined)

/** Everything a decision asks for, in the only order that makes sense */
export async function applyDecision(document, decision) {
  const { arms } = decision
  if (decision.remove) removeParts(document, decision.remove)
  if (decision.clean) clean(document)
  if (decision.pieces) dropPieces(document, decision.pieces)
  if (decision.cut) cut(document, decision.cut)
  if (decision.limbs) lowerLimbs(document, decision.limbs)
  if (decision.bend) bend(document, decision.bend)
  if (decision.curl) curl(document, decision.curl)
  if (decision.opaque) makeOpaque(document, decision.opaque)
  for (const iris of [decision.iris ?? []].flat()) {
    if (iris.from) resizeIris(document, iris)
    if (iris.clip) await clipIris(document, iris)
  }
  if (decision.swap) await swapColours(document, decision.swap)
  if (decision.paint) await paint(document, decision.paint)
  if (decision.lift) liftParts(document, decision.lift)
  if (decision.outline) outlineParts(document, decision.outline)
  if (decision.fade) fadeParts(document, decision.fade)
  if (decision.glow) glowParts(document, decision.glow)
  if (decision.colour) colourParts(document, decision.colour)
  if (decision.contrast) contrastParts(document, decision.contrast)
  if (decision.smooth) smooth(document)
  if (decision.uncolour) dropColours(document)
  if (decision.freeze) freeze(document, decision.freeze)
  keepClip(document, decision.clip, decision.loop, decision.as)
  if (decision.fit) fitBones(document, decision.fit)
  if (decision.rest) restBones(document)
  if (decision.chains) tieChains(document, decision.chains)
  if (decision.whole) turnWhole(document, decision.whole)
  if (decision.move) moveNamed(document, decision.move)
  if (arms) lowerArms(document, typeof arms === 'number' ? { down: arms } : arms)
  if (decision.bones) turnNamed(document, decision.bones)
}

/** What a shiny file needs when it is not built like the normal one. null takes something away. */
export function shinyDecision({ shiny, ...decision }) {
  const own = { ...decision, ...shiny }
  // The book has one name of clip for both files
  if (shiny?.clip) own.as = decision.clip
  return Object.fromEntries(Object.entries(own).filter(([, value]) => value !== null))
}

async function makeFile({ path, size }, place, file, decision, save) {
  const document = await readGlb(file)
  const { clip } = decision
  const renamed = clip && findClip(document, clip).getName() !== clip
  if (!needsCopy(decision, size) && !renamed) return { url: CDN + path, bytes: size }
  await applyDecision(document, decision)
  await compress(document, decision)
  const bytes = await writeGlb(document)
  save(place, bytes)
  return { url: `/${place}`, bytes: bytes.length }
}

/** Where our copies are, inside of public */
const folderOf = (id) => (isForm(id) ? 'models/forms' : 'models')

/**
 * The entry of a species or a form, or null when it has no usable model.
 * files: { regular, shiny? } as listed by the collection, and find gives the local copy of one.
 */
export async function makeEntry(id, files, decision, find, save) {
  if (decision.exclude) return null
  const { clip, turn } = decision
  const place = `${folderOf(id)}/${id}`
  const regular = await makeFile(
    files.regular,
    `${place}.glb`,
    await find(files.regular),
    decision,
    save,
  )
  const entry = { ...regular, ...(clip && { clip }), ...(turn && { turn }) }
  if (files.shiny && decision.shiny !== false) {
    const own = shinyDecision(decision)
    entry.shiny = await makeFile(
      files.shiny,
      `${place}-shiny.glb`,
      await find(files.shiny),
      own,
      save,
    )
  }
  return entry
}

const isSpecies = (id) => Number(id) >= 1 && Number(id) <= SPECIES

/**
 * Every reason why a book cannot be published. Local files are looked for with `sizeOf`. A book is of
 * species, or of `forms`: a Map with their numbers. A form can use the copy of its species.
 */
export function checkBook(book, sizeOf = (path) => statSync(path).size, forms) {
  const known = forms
    ? /^\/models\/(\d{1,4}|forms\/\d{5})(-shiny)?\.glb$/
    : /^\/models\/\d+(-shiny)?\.glb$/
  const problems = []
  for (const [id, entry] of Object.entries(book)) {
    if (forms && !forms.has(Number(id))) problems.push(`${id} is not a form`)
    if (!forms && !isSpecies(id)) problems.push(`${id} is not a species`)
    for (const { url, bytes } of [entry, entry.shiny].filter(Boolean)) {
      if (url.startsWith(CDN)) {
        if (bytes > HEAVY) problems.push(`${url} is too heavy`)
        continue
      }
      if (!known.test(url)) problems.push(`${url} is not a known place`)
      else if (sizeOf(url) !== bytes) problems.push(`${url} does not have ${bytes} bytes`)
      if (bytes > LIMIT) problems.push(`${url} is over the limit`)
    }
  }
  return problems
}
