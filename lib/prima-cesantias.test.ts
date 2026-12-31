import { describe, expect, it } from 'bun:test'

import { COLOMBIA_LABOR_CONSTANTS } from './colombia-labor-constants'
import {
  calculatePrimaCesantias,
  isEligibleForTransportAllowance,
  parseDays,
  parsePesos,
} from './prima-cesantias'

const c2026 = COLOMBIA_LABOR_CONSTANTS[2026]
const c2027 = COLOMBIA_LABOR_CONSTANTS[2027]

describe('prima y cesantías', () => {
  // Hand-calculated: base = 1.750.905 + 249.095 = 2.000.000.
  // Prima = 2.000.000 × 180 / 360; cesantías = 2.000.000 × 360 / 360;
  // intereses = 2.000.000 × 360 × 12 % / 360.
  it('minimum wage, full semester and full year', () => {
    expect(
      calculatePrimaCesantias(
        {
          monthlySalary: 1_750_905,
          semesterDays: 180,
          yearDays: 360,
          receivesTransportAllowance: true,
        },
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
        {
          monthlySalary: 5_000_000,
          semesterDays: 90,
          yearDays: 200,
          receivesTransportAllowance: true,
        },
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
        {
          monthlySalary: 2_500_000,
          semesterDays: 45,
          yearDays: 45,
          receivesTransportAllowance: true,
        },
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

  // Hand-calculated without the allowance (e.g. the employer provides
  // transport): prima = 1.750.905 × 180 / 360 = 875.452,5;
  // cesantías = 1.750.905; intereses = 1.750.905 × 12 % = 210.108,6.
  it('minimum wage without the transport allowance', () => {
    expect(
      calculatePrimaCesantias(
        {
          monthlySalary: 1_750_905,
          semesterDays: 180,
          yearDays: 360,
          receivesTransportAllowance: false,
        },
        c2026
      )
    ).toEqual({
      includesTransportAllowance: false,
      baseSalary: 1_750_905,
      prima: 875_453,
      cesantias: 1_750_905,
      cesantiasInterest: 210_109,
    })
  })

  it('ignores the transport allowance above 2 SMMLV even if requested', () => {
    const result = calculatePrimaCesantias(
      {
        monthlySalary: 2 * c2026.smmlv + 1,
        semesterDays: 180,
        yearDays: 360,
        receivesTransportAllowance: true,
      },
      c2026
    )
    expect(result.includesTransportAllowance).toBe(false)
    expect(result.baseSalary).toBe(2 * c2026.smmlv + 1)
  })

  it('is eligible for the transport allowance up to exactly 2 SMMLV', () => {
    expect(isEligibleForTransportAllowance(2 * c2026.smmlv, c2026)).toBe(true)
    expect(isEligibleForTransportAllowance(2 * c2026.smmlv + 1, c2026)).toBe(
      false
    )
    expect(isEligibleForTransportAllowance(0, c2026)).toBe(false)
  })

  it('caps the days at the semester and the year', () => {
    const result = calculatePrimaCesantias(
      {
        monthlySalary: 6_000_000,
        semesterDays: 400,
        yearDays: 900,
        receivesTransportAllowance: false,
      },
      c2026
    )
    expect(result.prima).toBe(3_000_000)
    expect(result.cesantias).toBe(6_000_000)
  })

  it('returns zeros for empty or invalid input', () => {
    expect(
      calculatePrimaCesantias(
        {
          monthlySalary: Number.NaN,
          semesterDays: -5,
          yearDays: Number.NaN,
          receivesTransportAllowance: true,
        },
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

  // Hand-calculated: base = 1.927.746 + 294.254 = 2.222.000.
  // Prima = 2.222.000 / 2; cesantías = 2.222.000;
  // intereses = 2.222.000 × 12 % = 266.640.
  it('2027 minimum wage with transport allowance, full year', () => {
    expect(
      calculatePrimaCesantias(
        {
          monthlySalary: 1_927_746,
          semesterDays: 180,
          yearDays: 360,
          receivesTransportAllowance: true,
        },
        c2027
      )
    ).toEqual({
      includesTransportAllowance: true,
      baseSalary: 2_222_000,
      prima: 1_111_000,
      cesantias: 2_222_000,
      cesantiasInterest: 266_640,
    })
  })

  // Hand-calculated: prima = 1.927.746 / 2 = 963.873;
  // intereses = 1.927.746 × 12 % = 231.329,52.
  it('2027 minimum wage without transport allowance, full year', () => {
    expect(
      calculatePrimaCesantias(
        {
          monthlySalary: 1_927_746,
          semesterDays: 180,
          yearDays: 360,
          receivesTransportAllowance: false,
        },
        c2027
      )
    ).toMatchObject({
      includesTransportAllowance: false,
      prima: 963_873,
      cesantias: 1_927_746,
      cesantiasInterest: 231_330,
    })
  })

  it('2027 transport allowance stops above 3.855.492', () => {
    const at = (monthlySalary: number) =>
      calculatePrimaCesantias(
        {
          monthlySalary,
          semesterDays: 180,
          yearDays: 360,
          receivesTransportAllowance: true,
        },
        c2027
      ).includesTransportAllowance
    expect(at(3_855_492)).toBe(true)
    expect(at(3_855_493)).toBe(false)
  })

  it('parses whole pesos with or without thousands separators', () => {
    expect(parsePesos('2500000')).toBe(2_500_000)
    expect(parsePesos(' 2.500.000 ')).toBe(2_500_000)
    expect(parsePesos('0')).toBe(0)
  })

  it('rejects amounts it would otherwise change silently', () => {
    for (const text of [
      '',
      '-2000000',
      '-2.000.000',
      '+2000000',
      '2.000.000,50',
      '2,000,000',
      '20.00.000',
      '2.5',
      '2 000 000',
      '0.500',
      '00.250.000',
      'abc',
      '1e7',
      '1234567890123',
    ]) {
      expect(parsePesos(text)).toBeNull()
    }
  })

  it('parses days within the period and rejects the rest', () => {
    expect(parseDays('180', 180)).toBe(180)
    expect(parseDays('0', 180)).toBe(0)
    for (const text of ['', '181', '-5', '4.5', '1e2', 'abc']) {
      expect(parseDays(text, 180)).toBeNull()
    }
  })
})
