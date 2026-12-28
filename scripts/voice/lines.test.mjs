import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { introduction } from '../../src/features/pokemon/view'
import { aloud, introduction as told, measured, readLines } from './lines.mjs'

const lines = readLines()

it('tells the text that the page shows', () => {
  for (let id = 1; id <= 1025; id++) {
    const { texts } = JSON.parse(readFileSync(`public/data/p/${id}.json`, 'utf8'))
    expect(told(texts)).toBe(introduction(texts))
  }
})

it('tells the species with their text, and the forms with only their name', () => {
  const by = new Map(lines.map(({ id, text }) => [id, text]))
  expect(by.size).toBe(lines.length)
  expect(by.get(6)).toMatch(/^Charizard\. Pokémon Llama\. Utiliza las alas/)
  expect(by.get(10034)).toBe('Mega-Charizard equis.')
  expect(by.get(10226)).toBe('Urshifu Gigamax, Estilo Brusco.')
})

it('writes signs and units as they are said', () => {
  expect(['Nidoran♀', 'Mr. Mime', 'Mime Jr.', 'Porygon-Z', 'Porygon2'].map(aloud)).toEqual([
    'Nidoran hembra',
    'Míster Mime',
    'Mime Júnior',
    'Porygon zeta',
    'Porygon dos',
  ])
  expect(measured('a 1 km, 120 km/h, −50 ºC y 20 000 años')).toBe(
    'a un kilómetro, 120 kilómetros por hora, menos 50 grados y 20000 años',
  )
  for (const { text } of lines) expect(text).not.toMatch(/\d ?(km|kg|cm|m|º|°|%)(?![a-z])/)
})

it('has everybody recorded', () => {
  expect(lines.filter(({ id }) => !existsSync(`public/voices/${id}.mp3`))).toEqual([])
})
