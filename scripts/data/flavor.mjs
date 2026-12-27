import { cleanText } from './csv.mjs'

const escapeForRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Returns the function that makes a Pokedex text of any game read as one of today: the oldest
 * wrote names in capitals and lost a full stop or a space now and then.
 * `cutWords` is for the games whose texts keep the hyphens of the original line breaks.
 */
export function flavorCleaner(speciesNames) {
  const names = new Map(speciesNames.map((name) => [name.toUpperCase(), name]))
  const longestFirst = [...names.keys()].sort((a, b) => b.length - a.length).map(escapeForRegExp)
  const capitalNames = new RegExp(`(?<!\\p{L})(${longestFirst.join('|')})(?!\\p{L})`, 'gu')

  return (raw, { cutWords = false } = {}) => {
    const text = cleanText(raw)
      .replace(/(\p{L})- ?(\p{L})/gu, (all, before, after) =>
        cutWords && /\p{Ll}/u.test(before + after) ? before + after : `${before}-${after}`,
      )
      .replace(/POK[éÉ]MON/g, 'Pokémon')
      .replace(capitalNames, (name) => names.get(name))
      .replace(/\p{Lu}{4,}/gu, (word) => word[0] + word.slice(1).toLowerCase())
      .replace(/(\p{Ll})\.(\p{Lu})/gu, '$1. $2')
    return /[.!?…”"»)]$/.test(text) ? text : `${text}.`
  }
}
