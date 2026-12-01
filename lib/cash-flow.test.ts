import { describe, expect, it } from 'bun:test'

import { buildCashFlowSeries } from './cash-flow'

const map = (entries: [number, number][]) => new Map(entries)

describe('buildCashFlowSeries', () => {
  it('keeps real spending up to today and follows the plan afterwards', () => {
    const planned = map([
      [1, 100],
      [3, 50],
      [5, 200],
    ])
    const actual = map([
      [1, 120],
      [2, 30],
    ])

    const data = buildCashFlowSeries(5, planned, actual, 3)

    expect(data.map((p) => p.planned)).toEqual([100, 100, 150, 150, 350])
    expect(data.map((p) => p.actual)).toEqual([
      120,
      150,
      150,
      undefined,
      undefined,
    ])
    // Starts at the real total today (150), then adds today's unpaid plan (50)
    // on day 4 and day 5's plan (200).
    expect(data.map((p) => p.projected)).toEqual([
      undefined,
      undefined,
      150,
      200,
      400,
    ])
  })

  it('does not project plans that were already paid', () => {
    const planned = map([
      [2, 100],
      [4, 80],
    ])
    const actual = map([[2, 100]])

    const data = buildCashFlowSeries(4, planned, actual, 2)

    expect(data.map((p) => p.projected)).toEqual([undefined, 100, 100, 180])
  })

  it('ends at real spending plus the remaining unpaid plan', () => {
    const planned = map([
      [10, 300],
      [20, 500],
      [30, 200],
    ])
    const actual = map([[5, 40]])

    const data = buildCashFlowSeries(30, planned, actual, 15)

    expect(data.at(-1)?.projected).toBe(40 + 500 + 200)
  })

  it('has no projection when the month is not the current one', () => {
    const data = buildCashFlowSeries(3, map([[1, 10]]), map([[2, 5]]), null)

    expect(data.map((p) => p.actual)).toEqual([0, 5, 5])
    expect(data.every((p) => p.projected === undefined)).toBe(true)
  })
})
