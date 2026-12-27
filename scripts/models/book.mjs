// Turns the reviewed decisions into the entries of the book and, when they ask for it, our copies.
import { statSync } from 'node:fs'
import {
  bend,
  clean,
  colourParts,
  contrastParts,
  cut,
  dropColours,
  dropPieces,
  findClip,
  freeze,
  keepClip,
  liftParts,
  makeOpaque,
  removeParts,
  resizeIris,
} from './edit.mjs'
import { clipIris, paint } from './eyes.mjs'
import { compress, readGlb, writeGlb } from './glb.mjs'
import { lowerArms, moveNamed, turnNamed, turnWhole } from './pose.mjs'
import { CDN } from './source.mjs'

/** Bigger files are too slow for a phone, so they get a copy of our own */
export const HEAVY = 1_000_000
export const LIMIT = 1_500_000

const EDITS =
  'remove clean pieces cut opaque uncolour move freeze loop arms bones whole as copy iris paint lift colour contrast bend'.split(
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
  if (decision.bend) bend(document, decision.bend)
  if (decision.opaque) makeOpaque(document, decision.opaque)
  for (const iris of [decision.iris ?? []].flat()) {
    if (iris.from) resizeIris(document, iris)
    if (iris.clip) await clipIris(document, iris)
  }
  if (decision.paint) await paint(document, decision.paint)
  if (decision.lift) liftParts(document, decision.lift)
  if (decision.colour) colourParts(document, decision.colour)
  if (decision.contrast) contrastParts(document, decision.contrast)
  if (decision.uncolour) dropColours(document)
  if (decision.freeze) freeze(document, decision.freeze)
  keepClip(document, decision.clip, decision.loop, decision.as)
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

async function makeFile({ path, size }, name, file, decision, save) {
  const document = await readGlb(file)
  const { clip } = decision
  const renamed = clip && findClip(document, clip).getName() !== clip
  if (!needsCopy(decision, size) && !renamed) return { url: CDN + path, bytes: size }
  await applyDecision(document, decision)
  await compress(document, decision)
  const bytes = await writeGlb(document)
  save(name, bytes)
  return { url: `/models/${name}`, bytes: bytes.length }
}

/**
 * The entry of a species, or null when it has no usable model.
 * files: { regular, shiny? } as listed by the collection, and find gives the local copy of one.
 */
export async function makeEntry(id, files, decision, find, save) {
  if (decision.exclude) return null
  const { clip, turn } = decision
  const regular = await makeFile(
    files.regular,
    `${id}.glb`,
    await find(files.regular),
    decision,
    save,
  )
  const entry = { ...regular, ...(clip && { clip }), ...(turn && { turn }) }
  if (files.shiny && decision.shiny !== false) {
    const own = shinyDecision(decision)
    entry.shiny = await makeFile(files.shiny, `${id}-shiny.glb`, await find(files.shiny), own, save)
  }
  return entry
}

/** Every reason why a book cannot be published. Local files are looked for with `sizeOf`. */
export function checkBook(book, sizeOf = (path) => statSync(path).size) {
  const problems = []
  for (const [id, entry] of Object.entries(book)) {
    if (!(Number(id) >= 1 && Number(id) <= 1025)) problems.push(`${id} is not a species`)
    for (const { url, bytes } of [entry, entry.shiny].filter(Boolean)) {
      if (url.startsWith(CDN)) {
        if (bytes > HEAVY) problems.push(`${url} is too heavy`)
        continue
      }
      if (!/^\/models\/\d+(-shiny)?\.glb$/.test(url)) problems.push(`${url} is not a known place`)
      else if (sizeOf(url) !== bytes) problems.push(`${url} does not have ${bytes} bytes`)
      if (bytes > LIMIT) problems.push(`${url} is over the limit`)
    }
  }
  return problems
}
