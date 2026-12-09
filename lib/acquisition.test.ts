import { describe, expect, it } from 'bun:test'

import {
  isValidSignupDateRange,
  parseSignupDateRange,
  summarizeSignupsBySource,
} from './acquisition'

describe('parseSignupDateRange', () => {
  it('includes the whole last day', () => {
    expect(parseSignupDateRange('2026-12-01', '2026-12-07')).toEqual({
      gte: new Date('2026-12-01T00:00:00.000Z'),
      lt: new Date('2026-12-08T00:00:00.000Z'),
    })
  })

  it('accepts a single day', () => {
    const range = parseSignupDateRange('2026-12-01', '2026-12-01')
    expect(range.lt.getTime() - range.gte.getTime()).toBe(24 * 60 * 60 * 1000)
  })

  it('rejects malformed, reversed or oversized ranges', () => {
    expect(() => parseSignupDateRange('2026-12-1', '2026-12-07')).toThrow()
    expect(() => parseSignupDateRange('2026-12-07', '2026-12-01')).toThrow()
    expect(() => parseSignupDateRange('2024-01-01', '2026-12-01')).toThrow()
    expect(() => parseSignupDateRange('2026-13-01', '2026-13-02')).toThrow()
  })
})

describe('isValidSignupDateRange', () => {
  it('accepts a range of up to a year and rejects the rest', () => {
    expect(isValidSignupDateRange('2026-01-01', '2026-12-31')).toBe(true)
    expect(isValidSignupDateRange('2026-12-08', '2026-12-07')).toBe(false)
    expect(isValidSignupDateRange('2025-01-01', '2026-12-31')).toBe(false)
    expect(isValidSignupDateRange('', '2026-12-31')).toBe(false)
  })
})

describe('summarizeSignupsBySource', () => {
  it('sorts sources by signups and counts the rest as unattributed', () => {
    expect(
      summarizeSignupsBySource(10, [
        { utmSource: 'twitter', _count: { _all: 2 } },
        { utmSource: 'google', _count: { _all: 5 } },
        { utmSource: null, _count: { _all: 1 } },
      ])
    ).toEqual({
      rows: [
        { source: 'google', signups: 5 },
        { source: 'twitter', signups: 2 },
        { source: null, signups: 1 },
      ],
      unattributed: 2,
      total: 10,
    })
  })

  it('keeps attributed signups without utm_source in their own null row', () => {
    // e.g. one with only utm_medium=email and one with only ref
    expect(
      summarizeSignupsBySource(3, [{ utmSource: null, _count: { _all: 2 } }])
    ).toEqual({
      rows: [{ source: null, signups: 2 }],
      unattributed: 1,
      total: 3,
    })
  })

  it('reports every signup as unattributed when none were tracked', () => {
    expect(summarizeSignupsBySource(3, [])).toEqual({
      rows: [],
      unattributed: 3,
      total: 3,
    })
  })
})
