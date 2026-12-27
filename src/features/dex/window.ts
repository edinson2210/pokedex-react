// Where everything goes in the list, from numbers alone, so that only what is near is rendered.

export interface GridMetrics {
  columns: number
  cellWidth: number
  /** Side of the picture */
  image: number
  rowHeight: number
  headHeight: number
}

export interface Section {
  /** Index of its first item in the whole list */
  first: number
  count: number
  top: number
  /** Top of its first row, under the heading */
  gridTop: number
  bottom: number
}

export interface DexLayout extends GridMetrics {
  sections: Section[]
  height: number
}

/** Number, name and types under the picture, plus the air between rows. */
const CAPTION = 124

/** Fewer results than columns get larger pictures and stay together in the middle. */
export function gridMetrics(width: number, count = Infinity): GridMetrics {
  const phone = width < 640
  const headHeight = phone ? 92 : 128
  const full = Math.max(2, Math.floor(width / (phone ? 176 : 224)))
  if (count > 0 && count < full) {
    const image = Math.min(Math.floor(width / count) - 40, 360 - 24 * count)
    return { columns: count, cellWidth: image + 40, image, rowHeight: image + CAPTION, headHeight }
  }
  const cellWidth = width / full
  const image = Math.min(Math.floor(cellWidth) - (phone ? 12 : 20), 236)
  return { columns: full, cellWidth, image, rowHeight: image + CAPTION, headHeight }
}

export function layoutDex(counts: number[], metrics: GridMetrics, headings: boolean): DexLayout {
  const sections: Section[] = []
  let first = 0
  let top = 0
  for (const count of counts) {
    const gridTop = top + (headings ? metrics.headHeight : 0)
    const bottom = gridTop + Math.ceil(count / metrics.columns) * metrics.rowHeight
    sections.push({ first, count, top, gridTop, bottom })
    first += count
    top = bottom
  }
  return { ...metrics, sections, height: top }
}

/** Items with any part between two heights, as [start, end). Empty is 0 to 0. */
export function visibleRange(layout: DexLayout, from: number, to: number) {
  let start = Infinity
  let end = 0
  for (const { first, count, gridTop, bottom } of layout.sections) {
    const rows = (bottom - gridTop) / layout.rowHeight
    const firstRow = Math.max(0, Math.floor((from - gridTop) / layout.rowHeight))
    const lastRow = Math.min(rows, Math.ceil((to - gridTop) / layout.rowHeight))
    if (lastRow <= firstRow) continue
    start = Math.min(start, first + firstRow * layout.columns)
    end = first + Math.min(count, lastRow * layout.columns)
  }
  return end ? { start, end } : { start: 0, end: 0 }
}

export function sectionAt(layout: DexLayout, y: number): number {
  const at = layout.sections.findIndex((section) => y < section.bottom)
  return at < 0 ? Math.max(0, layout.sections.length - 1) : at
}

const sectionOf = (layout: DexLayout, index: number) =>
  layout.sections.find(({ first, count }) => index < first + count) ?? layout.sections[0]

export function positionOf(layout: DexLayout, index: number) {
  const { first, gridTop } = sectionOf(layout, index)
  const row = Math.floor((index - first) / layout.columns)
  return { top: gridTop + row * layout.rowHeight, column: (index - first) % layout.columns }
}

/** First item of the row at a height, to keep the place when the columns change. */
export function itemAt(layout: DexLayout, y: number): number {
  const section = layout.sections[sectionAt(layout, y)]
  if (!section?.count) return 0
  const lastRow = Math.ceil(section.count / layout.columns) - 1
  const row = Math.floor((y - section.gridTop) / layout.rowHeight)
  return section.first + Math.min(lastRow, Math.max(0, row)) * layout.columns
}
