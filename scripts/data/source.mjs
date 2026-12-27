import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseCsv } from './csv.mjs'

const REPOSITORY = 'https://github.com/PokeAPI/pokeapi.git'
/** Pinned so that two runs give the same files. Change it to bring newer data. */
export const COMMIT = 'acf7a9d3a061c6865648e8dc6ce970ae664962fc'
const CSV_FOLDER = 'data/v2/csv'

/**
 * Reads the CSV files of PokeAPI from a small temporary checkout, removed when `use` ends.
 * The files are only ever read as text. A folder that already has them skips the download.
 */
export function withSource(folder, use) {
  if (folder) return use(tableReader(folder))
  const checkout = mkdtempSync(join(tmpdir(), 'pokedex-data-'))
  const git = (...args) => execFileSync('git', ['-C', checkout, ...args], { stdio: 'pipe' })
  try {
    git('init', '--quiet')
    git('remote', 'add', 'origin', REPOSITORY)
    git('sparse-checkout', 'set', '--no-cone', `/${CSV_FOLDER}/`)
    git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', COMMIT)
    git('checkout', '--quiet', 'FETCH_HEAD')
    return use(tableReader(join(checkout, CSV_FOLDER)))
  } finally {
    rmSync(checkout, { recursive: true, force: true })
  }
}

const tableReader = (folder) => (name) =>
  parseCsv(readFileSync(join(folder, `${name}.csv`), 'utf8'))
