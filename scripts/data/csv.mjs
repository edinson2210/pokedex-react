/** Minimal RFC 4180 reader: quoted fields may hold commas, line breaks and doubled quotes. */
function parseRows(text) {
  const rows = []
  let row = []
  let at = 0
  while (at < text.length) {
    let field
    if (text[at] === '"') {
      field = ''
      at++
      for (;;) {
        const quote = text.indexOf('"', at)
        if (quote === -1) throw new Error(`CSV row ${rows.length + 1}: unclosed quote`)
        field += text.slice(at, quote)
        at = quote + 1
        if (text[at] !== '"') break
        field += '"'
        at++
      }
    } else {
      let end = at
      while (end < text.length && text[end] !== ',' && text[end] !== '\n') end++
      field = text.slice(at, end)
      if (text[end] !== ',' && field.endsWith('\r')) field = field.slice(0, -1)
      at = end
    }
    row.push(field)
    if (text[at] === '\r') at++
    if (text[at] === ',') {
      at++
      // A comma at the very end of the file still opens one last empty field
      if (at < text.length) continue
      row.push('')
    } else if (at < text.length && text[at] !== '\n') {
      throw new Error(`CSV row ${rows.length + 1}: text after a closing quote`)
    }
    at++
    rows.push(row)
    row = []
  }
  return rows
}

/** Rows as objects keyed by the header. Every value is a string. */
export function parseCsv(text) {
  const [header, ...rows] = parseRows(text.replace(/^\ufeff/, ''))
  return rows
    .filter((row) => row.length > 1 || row[0] !== '')
    .map((row, index) => {
      if (row.length !== header.length) {
        throw new Error(`CSV row ${index + 2}: ${row.length} fields, expected ${header.length}`)
      }
      return Object.fromEntries(header.map((key, column) => [key, row[column]]))
    })
}

/** Game texts carry the line breaks of the original screen: undo them. */
export function cleanText(text) {
  return text
    .replace(/\u00ad\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
