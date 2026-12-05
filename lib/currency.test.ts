import { describe, expect, it } from 'bun:test'

import { parseCurrencyInputOrZero } from './currency'

// An untouched "initial balance" field submitted '' and reached the server as
// NaN, so creating an account failed with a ZodError.
describe('parseCurrencyInputOrZero', () => {
  it('treats an empty or missing value as zero', () => {
    expect(parseCurrencyInputOrZero('')).toBe(0)
    expect(parseCurrencyInputOrZero('   ')).toBe(0)
    expect(parseCurrencyInputOrZero(null)).toBe(0)
  })

  it('parses formatted amounts', () => {
    expect(parseCurrencyInputOrZero('1.250.000')).toBe(1250000)
    expect(parseCurrencyInputOrZero('1.250,50')).toBe(1250.5)
  })

  it('keeps unparseable input as NaN so validation rejects it', () => {
    expect(parseCurrencyInputOrZero('abc')).toBeNaN()
  })
})
