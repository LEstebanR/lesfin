import { describe, expect, it } from 'bun:test'

import { buildCashFlowSeries } from './cash-flow'

const map = (entries: [number, number][]) => new Map(entries)

describe('buildCashFlowSeries', () => {
  it('keeps real spending up to today and stops the actual line there', () => {
    const data = buildCashFlowSeries(
      4,
      map([[1, 100]]),
      map([
        [1, 120],
        [2, 30],
      ]),
      2
    )

    expect(data.map((p) => p.actual)).toEqual([120, 150, undefined, undefined])
    expect(data[0].projected).toBeUndefined()
    expect(data[1].projected).toBe(150)
  })

  it('stays below the plan, with the same shape, when under budget', () => {
    // Plan for today is 1000 but only 19 was spent (the reported case).
    const planned = map([
      [1, 1000],
      [5, 300],
      [10, 200],
    ])
    const data = buildCashFlowSeries(10, planned, map([[1, 19]]), 1)

    for (const point of data) {
      expect(point.projected).toBe(point.planned - 981)
    }
  })

  it('stays above the plan, with the same shape, when over budget', () => {
    const planned = map([
      [2, 100],
      [6, 400],
    ])
    const actual = map([
      [2, 100],
      [3, 250],
    ])
    const data = buildCashFlowSeries(8, planned, actual, 4)

    for (const point of data.slice(3)) {
      expect(point.projected).toBe(point.planned + 250)
    }
    expect(data.at(-1)?.projected).toBe(750)
  })

  it('has no projection when the month is not the current one', () => {
    const data = buildCashFlowSeries(3, map([[1, 10]]), map([[2, 5]]), null)

    expect(data.map((p) => p.actual)).toEqual([0, 5, 5])
    expect(data.every((p) => p.projected === undefined)).toBe(true)
  })
})
