import { describe, expect, it } from 'bun:test'

import { COLOMBIA_LABOR_CONSTANTS } from './colombia-labor-constants'
import {
  calculatePrimaCesantias,
  receivesTransportAllowance,
} from './prima-cesantias'

const c2026 = COLOMBIA_LABOR_CONSTANTS[2026]

describe('prima y cesantías', () => {
  // Hand-calculated: base = 1.750.905 + 249.095 = 2.000.000.
  // Prima = 2.000.000 × 180 / 360; cesantías = 2.000.000 × 360 / 360;
  // intereses = 2.000.000 × 360 × 12 % / 360.
  it('minimum wage, full semester and full year', () => {
    expect(
      calculatePrimaCesantias(
        { monthlySalary: 1_750_905, semesterDays: 180, yearDays: 360 },
        c2026
      )
    ).toEqual({
      includesTransportAllowance: true,
      baseSalary: 2_000_000,
      prima: 1_000_000,
      cesantias: 2_000_000,
      cesantiasInterest: 240_000,
    })
  })

  // Hand-calculated: 5.000.000 > 2 SMMLV, so no transport allowance.
  // Prima = 5.000.000 × 90 / 360 = 1.250.000;
  // cesantías = 5.000.000 × 200 / 360 = 2.777.777,78;
  // intereses = 2.777.777,78 × 200 × 12 % / 360 = 185.185,19.
  it('salary above 2 SMMLV with partial periods', () => {
    expect(
      calculatePrimaCesantias(
        { monthlySalary: 5_000_000, semesterDays: 90, yearDays: 200 },
        c2026
      )
    ).toEqual({
      includesTransportAllowance: false,
      baseSalary: 5_000_000,
      prima: 1_250_000,
      cesantias: 2_777_778,
      cesantiasInterest: 185_185,
    })
  })

  // Hand-calculated: base = 2.500.000 + 249.095 = 2.749.095.
  // Prima = cesantías = 2.749.095 × 45 / 360 = 343.636,875;
  // intereses = 343.636,875 × 45 × 12 % / 360 = 5.154,55.
  it('new employee with 45 days', () => {
    expect(
      calculatePrimaCesantias(
        { monthlySalary: 2_500_000, semesterDays: 45, yearDays: 45 },
        c2026
      )
    ).toEqual({
      includesTransportAllowance: true,
      baseSalary: 2_749_095,
      prima: 343_637,
      cesantias: 343_637,
      cesantiasInterest: 5_155,
    })
  })

  it('includes the transport allowance up to exactly 2 SMMLV', () => {
    expect(receivesTransportAllowance(2 * c2026.smmlv, c2026)).toBe(true)
    expect(receivesTransportAllowance(2 * c2026.smmlv + 1, c2026)).toBe(false)
    expect(receivesTransportAllowance(0, c2026)).toBe(false)
  })

  it('caps the days at the semester and the year', () => {
    const result = calculatePrimaCesantias(
      { monthlySalary: 6_000_000, semesterDays: 400, yearDays: 900 },
      c2026
    )
    expect(result.prima).toBe(3_000_000)
    expect(result.cesantias).toBe(6_000_000)
  })

  it('returns zeros for empty or invalid input', () => {
    expect(
      calculatePrimaCesantias(
        { monthlySalary: Number.NaN, semesterDays: -5, yearDays: Number.NaN },
        c2026
      )
    ).toEqual({
      includesTransportAllowance: false,
      baseSalary: 0,
      prima: 0,
      cesantias: 0,
      cesantiasInterest: 0,
    })
  })
})
