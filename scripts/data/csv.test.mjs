import { describe, expect, it } from 'vitest'
import { cleanText, parseCsv } from './csv.mjs'

describe('parseCsv', () => {
  it('keys every row by the header', () => {
    expect(parseCsv('id,name\n1,uno\n2,dos\n')).toEqual([
      { id: '1', name: 'uno' },
      { id: '2', name: 'dos' },
    ])
  })

  it('keeps commas, newlines and escaped quotes of quoted fields', () => {
    expect(parseCsv('id,text,z\n1,"a, b\nc ""d""",9\n')).toEqual([
      { id: '1', text: 'a, b\nc "d"', z: '9' },
    ])
  })

  it('reads CRLF, empty fields and a last line without a break', () => {
    expect(parseCsv('a,b,c\r\n1,,"" \r\n,2,'.replace('"" ', '""'))).toEqual([
      { a: '1', b: '', c: '' },
      { a: '', b: '2', c: '' },
    ])
  })

  it('returns nothing for a file with only a header', () => {
    expect(parseCsv('a,b\n')).toEqual([])
  })

  it('rejects a row with the wrong number of fields and an open quote', () => {
    expect(() => parseCsv('a,b\n1\n')).toThrow('row 2: 1 fields, expected 2')
    expect(() => parseCsv('a,b\n1,"x\n')).toThrow('unclosed quote')
  })
})

describe('cleanText', () => {
  it('joins words cut by a soft hyphen and turns breaks into single spaces', () => {
    expect(cleanText('Una se\u00ad\nmilla\fcrece  al\nsol. ')).toBe('Una semilla crece al sol.')
  })

  it('removes a soft hyphen in the middle of a word', () => {
    expect(cleanText('Poké\u00admon')).toBe('Pokémon')
  })
})
