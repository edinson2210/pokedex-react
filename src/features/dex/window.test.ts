import { describe, expect, it } from 'vitest'
import { gridMetrics, itemAt, layoutDex, positionOf, sectionAt, visibleRange } from './window'

const metrics = { columns: 3, cellWidth: 80, image: 60, rowHeight: 100, headHeight: 50 }
// Head 0-50, rows 50-250 (4 items), head 250-300, rows 300-600 (7 items)
const layout = layoutDex([4, 7], metrics, true)

describe('layout', () => {
  it('starts each section on its own row, under its heading', () => {
    expect(layout.height).toBe(600)
    expect(layout.sections[1]).toMatchObject({ first: 4, top: 250, gridTop: 300 })
    expect(positionOf(layout, 0)).toEqual({ top: 50, column: 0 })
    expect(positionOf(layout, 3)).toEqual({ top: 150, column: 0 })
    expect(positionOf(layout, 4)).toEqual({ top: 300, column: 0 })
    expect(positionOf(layout, 10)).toEqual({ top: 500, column: 0 })
  })

  it('leaves no room for headings when there are none, nor for an empty list', () => {
    expect(layoutDex([4], metrics, false).height).toBe(200)
    expect(layoutDex([0], metrics, false).height).toBe(0)
  })
})

describe('window', () => {
  it('covers whole rows, across sections', () => {
    expect(visibleRange(layout, 0, 100)).toEqual({ start: 0, end: 3 })
    expect(visibleRange(layout, 149, 151)).toEqual({ start: 0, end: 4 })
    expect(visibleRange(layout, 150, 301)).toEqual({ start: 3, end: 7 })
  })

  it('stops at the edges', () => {
    expect(visibleRange(layout, -500, 9999)).toEqual({ start: 0, end: 11 })
    expect(visibleRange(layout, 500, 9999)).toEqual({ start: 10, end: 11 })
    expect(visibleRange(layout, 600, 900)).toEqual({ start: 0, end: 0 })
    expect(visibleRange(layout, -300, 0)).toEqual({ start: 0, end: 0 })
    expect(visibleRange(layout, 0, 50)).toEqual({ start: 0, end: 0 })
    expect(visibleRange(layoutDex([0], metrics, false), 0, 900)).toEqual({ start: 0, end: 0 })
  })

  it('tells the section and the item at a height', () => {
    expect([-10, 0, 249, 250, 9999].map((y) => sectionAt(layout, y))).toEqual([0, 0, 0, 1, 1])
    expect([-10, 60, 160, 260, 9999].map((y) => itemAt(layout, y))).toEqual([0, 0, 3, 4, 10])
  })
})

describe('metrics', () => {
  it('shows few results larger, without making the cells wider than they need', () => {
    expect(gridMetrics(1392, 1)).toMatchObject({ columns: 1, image: 336, cellWidth: 376 })
    expect(gridMetrics(388, 1).columns).toBe(1)
    expect(gridMetrics(388, 1).image).toBeLessThanOrEqual(388)
    expect(gridMetrics(388, 2)).toEqual(gridMetrics(388))
    expect(gridMetrics(1392, 6)).toEqual(gridMetrics(1392))
    expect(gridMetrics(1392, 0)).toEqual(gridMetrics(1392))
  })

  it('keeps two columns on the narrowest phone and grows with the page', () => {
    expect(gridMetrics(296).columns).toBe(2)
    expect(gridMetrics(388).columns).toBe(2)
    expect(gridMetrics(1392).columns).toBe(6)
    for (let width = 280; width < 2000; width += 7) {
      const { columns, image } = gridMetrics(width)
      expect(image).toBeLessThanOrEqual(width / columns)
    }
  })
})
