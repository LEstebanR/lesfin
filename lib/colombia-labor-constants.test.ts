import { afterEach, describe, expect, it, setSystemTime } from 'bun:test'

import {
  COLOMBIA_LABOR_CONSTANTS,
  colombiaLaborConstantsAt,
  startOfBogotaYear,
} from './colombia-labor-constants'
import { calculatePrimaCesantias } from './prima-cesantias'

const LAST_MINUTE_OF_2026 = new Date('2026-12-31T23:59:00-05:00')
const FIRST_MINUTE_OF_2027 = new Date('2027-01-01T00:00:00-05:00')

describe('colombiaLaborConstantsAt', () => {
  afterEach(() => {
    setSystemTime()
  })

  it('switches to 2027 at midnight in Bogotá, not UTC', () => {
    expect(colombiaLaborConstantsAt(LAST_MINUTE_OF_2026).year).toBe(2026)
    expect(colombiaLaborConstantsAt(FIRST_MINUTE_OF_2027).year).toBe(2027)
    // 2027-01-01 03:00 UTC is still December 31 in Bogotá.
    expect(
      colombiaLaborConstantsAt(new Date('2027-01-01T03:00:00Z')).year
    ).toBe(2026)
  })

  it('uses the current time by default', () => {
    setSystemTime(LAST_MINUTE_OF_2026)
    expect(colombiaLaborConstantsAt()).toEqual(COLOMBIA_LABOR_CONSTANTS[2026])
    setSystemTime(FIRST_MINUTE_OF_2027)
    expect(colombiaLaborConstantsAt()).toEqual(COLOMBIA_LABOR_CONSTANTS[2027])
  })

  it('makes the calculator default to the constants in force', () => {
    const input = {
      monthlySalary: 1_000_000,
      semesterDays: 180,
      yearDays: 360,
      receivesTransportAllowance: true,
    }
    setSystemTime(LAST_MINUTE_OF_2026)
    expect(calculatePrimaCesantias(input).baseSalary).toBe(1_249_095)
    setSystemTime(FIRST_MINUTE_OF_2027)
    expect(calculatePrimaCesantias(input).baseSalary).toBe(1_294_254)
  })

  it('falls back to the nearest known year outside the table', () => {
    expect(
      colombiaLaborConstantsAt(new Date('2030-06-01T12:00:00Z')).year
    ).toBe(2027)
    expect(
      colombiaLaborConstantsAt(new Date('2020-06-01T12:00:00Z')).year
    ).toBe(2026)
  })

  it('starts the year at midnight in Bogotá', () => {
    expect(startOfBogotaYear(2027).toISOString()).toBe(
      '2027-01-01T05:00:00.000Z'
    )
  })
})
